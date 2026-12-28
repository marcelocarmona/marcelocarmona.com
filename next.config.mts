import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

import bundleAnalyzer from '@next/bundle-analyzer'
import { withSentryConfig } from '@sentry/nextjs/config'
import type { NextConfig } from 'next'

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

// maplibre-gl v6 loads its worker by URL, and the worker imports a sibling
// `maplibre-gl-shared.mjs` that neither Turbopack nor webpack emit. Serve both
// from public/maplibre (see SfCrashMapAtlas `setWorkerUrl`). Doing it here
// rather than in an npm pre-script covers every `next dev`/`next build` entry
// point, including a bare `next build` on Vercel.
function copyMaplibreWorker() {
  const requireFromRoot = createRequire(path.join(process.cwd(), 'package.json'))
  const dist = path.join(path.dirname(requireFromRoot.resolve('maplibre-gl/package.json')), 'dist')
  const dest = path.join(process.cwd(), 'public', 'maplibre')
  mkdirSync(dest, { recursive: true })

  for (const file of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
    const source = readFileSync(path.join(dist, file))
    const target = path.join(dest, file)
    if (existsSync(target) && readFileSync(target).equals(source)) continue
    writeFileSync(target, source)
  }
}

copyMaplibreWorker()

// React needs eval in development for its debugging tools. Production doesn't.
const developmentScriptSources = process.env.NODE_ENV === 'development' ? "'unsafe-eval'" : ''

// You might need to insert additional domains in script-src if you are using external services
const ContentSecurityPolicy = `
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  form-action 'self';
  frame-ancestors 'none';
  script-src 'self' ${developmentScriptSources} 'unsafe-inline' giscus.app marcelocarmona-com.disqus.com www.googletagmanager.com www.google-analytics.com https://static.cloudflareinsights.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src * blob: data:;
  media-src 'self';
  connect-src *;
  font-src 'self';
  frame-src giscus.app disqus.com www.youtube.com codesandbox.io;
  worker-src 'self' blob:;
`

const securityHeaders = [
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
  {
    key: 'Content-Security-Policy',
    value: ContentSecurityPolicy.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim(),
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-DNS-Prefetch-Control
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Feature-Policy
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Access-Control-Allow-Origin',
    value: '*',
  },
]

const nextConfig: NextConfig = withBundleAnalyzer({
  reactStrictMode: true,
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com' }],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
  async redirects() {
    return [
      { source: '/book', destination: '/contact', permanent: true },
      { source: '/es/book', destination: '/es/contact', permanent: true },
      { source: '/book.md', destination: '/contact.md', permanent: true },
      { source: '/es/book.md', destination: '/es/contact.md', permanent: true },
      {
        source: '/diagrams-you-can-break',
        destination: '/interactive-distributed-systems',
        permanent: true,
      },
      {
        source: '/cv',
        destination: 'https://www.linkedin.com/in/carmonamarcelo',
        permanent: false,
        basePath: false,
      },
    ]
  },
  webpack: (config, { dev, isServer }) => {
    if (!dev && !isServer) {
      // Disable eval-source-map in production to comply with CSP
      config.devtool = false
    }

    return config
  },
})

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/build/

  // Suppresses source map uploading logs during build
  silent: true,
  org: 'marcelo-carmona',
  project: 'marcelocarmona',

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Routes browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers. (increases server load)
  // The proxy matcher excludes this route so client-side error reporting keeps working.
  tunnelRoute: '/monitoring',

  webpack: {
    // Tree-shakes Sentry SDK logger statements from the bundle
    treeshake: {
      removeDebugLogging: true,
    },

    // Enables automatic instrumentation of Vercel Cron Monitors.
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,
  },
})
