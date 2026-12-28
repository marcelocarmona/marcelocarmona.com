import type { ComponentType } from 'react'
import type { MDXContent } from 'mdx/types'
import { CodeSandbox } from '@/components/MdxEmbed'
import AuthorLayout from '@/layouts/AuthorLayout'
import PostLayout from '@/layouts/PostLayout'
import PostSimple from '@/layouts/PostSimple'
import Image from './Image'
import { HashRingDemo, MathStyles, QuorumDemo, TailLatencyDemo } from './LazyMdxComponents'
import CustomLink from './Link'
import TOCInline from './TOCInline'
import Pre from './Pre'

const Layouts: Record<string, ComponentType<any>> = {
  AuthorLayout,
  PostLayout,
  PostSimple,
}

const BaseMDXComponents = {
  CodeSandbox,
  Image,
  TOCInline,
  a: CustomLink,
  pre: Pre,
  HashRingDemo,
  QuorumDemo,
  TailLatencyDemo,
  wrapper: ({ layout, ...rest }: { layout: string; [key: string]: any }) => {
    const Layout = Layouts[layout] || PostLayout
    return (
      <>
        {rest.frontMatter?.hasMath && <MathStyles />}
        <Layout {...rest} />
      </>
    )
  },
}

export const MDXLayoutRenderer = ({
  layout,
  Content,
  ...rest
}: {
  layout: string
  Content: MDXContent
  [key: string]: any
}) => <Content layout={layout} components={BaseMDXComponents} {...rest} />
