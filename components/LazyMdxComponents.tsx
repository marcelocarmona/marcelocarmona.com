'use client'

import dynamic from 'next/dynamic'

// These calls have to stay in a client file. Next.js doesn't code split client
// components that a server component loads through `next/dynamic`, so moving them into
// MDXComponents.tsx would ship every demo with every post.
export const HashRingDemo = dynamic(() => import('./diagrams/HashRingDemo'))
export const QuorumDemo = dynamic(() => import('./diagrams/QuorumDemo'))
export const TailLatencyDemo = dynamic(() => import('./diagrams/TailLatencyDemo'))

// Same idea for the KaTeX stylesheet: only posts that actually render math pay for it.
export const MathStyles = dynamic(() => import('./MathStyles'))
