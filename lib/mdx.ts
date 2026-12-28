import fs from 'fs'
import matter from 'gray-matter'
import path from 'path'
import * as jsxRuntime from 'react/jsx-runtime'
import vitesseDark from 'shiki/themes/vitesse-dark.mjs'
import { SUPPORTED_LOCALES } from '@/lib/i18n/config'
import { POSTS_PER_PAGE } from '@/lib/posts'
import type { ContentFrontMatter, Locale, MdxFile, TocHeading } from '@/types/content'
import { normalizeLocale } from './locales'
import getAllFilesRecursively from './utils/files'
import remarkTocHeadings from './remark-toc-headings'
import remarkImgToJsx from './remark-img-to-jsx'
import { buildVideoFrontMatter } from './video'

const root = process.cwd()

/*
 * Shiki runs at build time, so no highlighter ships to the browser.
 *
 * `defaultColor: false` stops Shiki writing inline colors and emits
 * `--shiki-light` / `--shiki-dark` per token instead, which hands the palette to
 * css/shiki.css. `langs` is pinned to what the posts actually use rather than
 * pulling the full grammar bundle.
 *
 * Three vitesse-dark colors fail WCAG AA against the block surface (#121212).
 * Measured in-browser: comments 3.89:1, punctuation 3.26:1, and the translucent
 * string variant 2.36:1. `colorReplacements` lifts each one over 4.5:1 while
 * keeping its hue, so comments still read as recessive.
 *
 * Keys must be lowercase: Shiki looks them up with `color.toLowerCase()`, so
 * the theme's own uppercase hex values would never match.
 */
const accessibleVitesseDark = {
  ...vitesseDark,
  colorReplacements: {
    ...vitesseDark.colorReplacements,
    '#758575dd': '#7e8e7e', // comments       3.89 -> 5.90
    '#666666': '#8a8a8a', // punctuation    3.26 -> 5.42
    '#c98a7d77': '#b87f72', // string accents 2.36 -> 5.64
  },
}

const rehypePrettyCodeOptions = {
  theme: { light: 'vitesse-light', dark: accessibleVitesseDark },
  defaultColor: false as const,
  keepBackground: false,
  defaultLang: 'plaintext',
}

export function getFiles(type: string): string[] {
  const prefixPaths = path.join(root, 'data', type)
  const files = getAllFilesRecursively(prefixPaths)
  // Only want to return blog/path and ignore root, replace is needed to work on Windows
  return files.map((file: string) => file.slice(prefixPaths.length + 1).replace(/\\/g, '/'))
}

export function formatSlug(slug: string): string {
  return slug.replace(/\.(mdx|md)/, '')
}

export function dateSortDesc(a: string | null | undefined, b: string | null | undefined): number {
  const first = a || ''
  const second = b || ''
  if (first > second) return -1
  if (first < second) return 1
  return 0
}

export async function getFileBySlug(type: string, slug: string): Promise<MdxFile> {
  const [
    { compile, run },
    { default: remarkGfm },
    { default: remarkMath },
    { default: rehypeSlug },
    { default: rehypeAutolinkHeadings },
    { default: rehypeKatex },
    { default: rehypePrettyCode },
  ] = await Promise.all([
    import('@mdx-js/mdx'),
    import('remark-gfm'),
    import('remark-math'),
    import('rehype-slug'),
    import('rehype-autolink-headings'),
    import('rehype-katex'),
    import('rehype-pretty-code'),
  ])

  const mdxPath = path.join(root, 'data', type, `${slug}.mdx`)
  const mdPath = path.join(root, 'data', type, `${slug}.md`)
  const source = fs.existsSync(mdxPath)
    ? fs.readFileSync(mdxPath, 'utf8')
    : fs.readFileSync(mdPath, 'utf8')

  const { content, data: frontmatter } = matter(source) as {
    content: string
    data: Record<string, any>
  }
  const toc: TocHeading[] = []

  const code = String(
    await compile(content, {
      outputFormat: 'function-body',
      remarkPlugins: [
        [remarkTocHeadings, { exportRef: toc }],
        remarkGfm,
        remarkMath,
        remarkImgToJsx,
      ],
      rehypePlugins: [
        rehypeSlug,
        rehypeAutolinkHeadings,
        rehypeKatex,
        [rehypePrettyCode, rehypePrettyCodeOptions],
      ],
    })
  )
  const { default: Content } = await run(code, jsxRuntime)

  // rehype-katex only emits `katex` class names when remark-math actually matched
  // math delimiters, so the compiled output is an exact signal for whether this post
  // needs the KaTeX stylesheet. Checking the source for `$` instead would false-positive
  // on every shell snippet.
  const hasMath = code.includes('katex')

  return {
    Content,
    toc,
    frontMatter: {
      slug,
      fileName: fs.existsSync(mdxPath) ? `${slug}.mdx` : `${slug}.md`,
      ...frontmatter,
      lang: normalizeLocale(frontmatter.lang),
      locale: normalizeLocale(frontmatter.lang),
      date: frontmatter.date ? new Date(frontmatter.date).toISOString() : null,
      video: buildVideoFrontMatter(frontmatter, slug),
      hasMath,
    } as ContentFrontMatter,
  }
}

export async function getAllFilesFrontMatter(
  folder: string,
  options: { locale?: string } = {}
): Promise<ContentFrontMatter[]> {
  const { locale } = options
  const targetLocale = locale ? normalizeLocale(locale) : null
  const prefixPaths = path.join(root, 'data', folder)

  const files = getAllFilesRecursively(prefixPaths)

  const allFrontMatter: ContentFrontMatter[] = []

  files.forEach((file: string) => {
    // Replace is needed to work on Windows
    const fileName = file.slice(prefixPaths.length + 1).replace(/\\/g, '/')
    // Remove Unexpected File
    if (path.extname(fileName) !== '.md' && path.extname(fileName) !== '.mdx') {
      return
    }
    const source = fs.readFileSync(file, 'utf8')
    const { data: frontmatter } = matter(source) as { data: Record<string, any> }
    const currentLocale = normalizeLocale(frontmatter.lang)
    if (frontmatter.draft !== true && (!targetLocale || currentLocale === targetLocale)) {
      allFrontMatter.push({
        ...frontmatter,
        slug: formatSlug(fileName),
        fileName,
        lang: currentLocale,
        locale: currentLocale,
        date: frontmatter.date ? new Date(frontmatter.date).toISOString() : null,
        video: buildVideoFrontMatter(frontmatter, formatSlug(fileName)),
      } as ContentFrontMatter)
    }
  })

  return allFrontMatter.sort((a, b) => dateSortDesc(a.date, b.date))
}

/** Locales whose blog archive reaches this page, so hreflang never links to a 404. */
export async function getBlogPageLocales(page: number): Promise<Locale[]> {
  const posts = await getAllFilesFrontMatter('blog')
  return SUPPORTED_LOCALES.filter((locale) => {
    const postCount = posts.filter((post) => post.locale === locale).length
    return page <= Math.ceil(postCount / POSTS_PER_PAGE)
  })
}
