# marcelocarmona.com

Personal website and blog, built with Next.js, Tailwind CSS, and MD/MDX content.

The site currently includes:

- English and Spanish routes
- Blog, guides, projects, tags, and about pages
- Contact pages at `/contact` and `/es/contact`
- Vercel Analytics and Speed Insights in production

## Stack

- Next.js 16
- React 19
- Tailwind CSS 4
- MDX via `mdx-bundler`
- Giscus comments
- Optional Sentry and newsletter integrations

## Requirements

- Node.js `24.x`
- npm

## Local development

Install dependencies:

```bash
npm install
```

Start the standard development server:

```bash
npm run dev
```

Build and serve production locally:

```bash
npm run build
npm run serve
```

The app runs at `http://localhost:3000`.

Run the checks used in CI:

```bash
npm run lint:check
npm test
npm run build
```

## Property-based UI tests (Bombadil)

[Bombadil](https://antithesishq.github.io/bombadil/) explores the site with random clicks, scrolls, navigation, and inputs, and checks properties on every state it captures.

- `bombadil/specification.ts`: entry point. It only re-exports. Bombadil checks every exported property and runs every exported action generator.
- `bombadil/properties/`: custom properties, grouped by concern.
- The built-in defaults are always included. They fail on uncaught exceptions, unhandled promise rejections, `console.error`, and HTTP 4xx/5xx responses.

Run it against a local production server (Chrome must be installed):

```bash
npm run build && npm run serve   # in one terminal
npm run test:bombadil            # in another
npm run test:bombadil:inspect    # step through the last trace
```

`BOMBADIL_ORIGIN` (default `http://localhost:3000`) and `BOMBADIL_TIME_LIMIT` (default `2m`) override the target and duration. To replay a failing run, use the `--reproduce` command Bombadil prints.

The [Bombadil workflow](.github/workflows/bombadil.yml) runs for 2 minutes on pull requests, skipping changes limited to repository documentation or the separate TRMNL project. It runs for 10 minutes on `main` nightly at 3:17 a.m. Pacific and for 10 minutes when started manually from GitHub Actions. Failed runs upload the `bombadil-output` trace artifact when available.

## React Doctor

[React Doctor](https://react.doctor) rules run as part of ESLint through [`eslint-plugin-react-doctor`](https://www.npmjs.com/package/eslint-plugin-react-doctor). They check React code for bugs, performance, accessibility, security, and maintainability issues, so they show up in the editor, in `npm run lint`, in the pre-commit hook, and in CI.

The lint is strict: `npm run lint:check` (used by CI) and the pre-commit hook fail on any warning, not only on errors.

When a finding is a deliberate tradeoff, disable it on that line and say why:

```tsx
// eslint-disable-next-line react-doctor/no-giant-component -- one SVG driven by a single step
```

Rules that don't fit this stack are turned off in `eslint.config.js`, each with a comment explaining why.

## Environment variables

Use `.env.example` as a starting point for `.env.local`.

Most variables are optional and only needed if you want to enable:

- Giscus, Utterances, or Disqus comments
- Sentry
- Newsletter provider API routes

If you are only editing content, layout, or styles, you can usually leave them unset.

## Where to edit

- `data/siteMetadata.ts`: site metadata, social links, analytics, comments, newsletter settings
- `data/blog/`: blog posts in `.md` or `.mdx`
- `data/authors/default.md`: author profile
- `data/projectsData.ts`: projects page data
- `data/headerNavLinks.ts`: navigation links
- `data/ui/`: localized UI copy
- `app/`: routes, metadata, feeds, robots, sitemap
- `components/`: shared UI, embeds, analytics, and comments
- `layouts/`: post and list layouts
- `public/static/`: images and favicons
- `css/tailwind.css`: Tailwind theme tokens and global styling

## Writing posts

Posts live in `data/blog/` and can use `.md` or `.mdx`.

Typical frontmatter:

```md
---
title: 'My Post'
date: '2026-03-25'
tags: ['Next.js', 'MDX']
summary: 'Short description'
draft: false
lang: en
translationKey: my-post
layout: PostLayout
---
```

Notes:

- `lang` defaults to English. Use `lang: es` for Spanish posts.
- Use the same `translationKey` to pair English and Spanish versions of the same article.
- `summary`, `draft`, `layout`, `images`, `authors`, and `canonicalUrl` are optional.

To scaffold a new post:

```bash
node ./scripts/compose.mts
```

## Deployment

This repository is set up for Vercel.

If you add new third-party scripts or providers, review `next.config.mts` and update the Content Security Policy as needed.
