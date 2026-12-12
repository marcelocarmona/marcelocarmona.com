import type { ProjectData } from '@/types/site'

const projectsData: ProjectData[] = [
  {
    title: 'InkPulse',
    description:
      'A desk display for Codex usage. My Mac reads the account limits and sends a monochrome image to a 7.5-inch e-paper screen.',
    imgSrc: '/static/images/blog/inkpulse-codex-usage.png',
    href: '/inkpulse-codex-usage-display',
  },
  {
    title: 'marcelocarmona.com',
    description: `A multilingual Next.js and MDX site for technical writing, localized routes,
    RSS feeds, structured data, and performance-minded static pages.`,
    imgSrc: '/static/images/twitter-card.png',
    href: 'https://github.com/marcelocarmona/marcelocarmona.com',
  },
  {
    title: 'Frontend engineering guides',
    description: `Curated writing paths around React, Next.js, frontend architecture, performance,
    and platform tradeoffs for product engineering teams.`,
    imgSrc: '/static/images/marcelocarmona_talk.png',
    href: '/guides',
  },
  {
    title: 'SF Crash Map',
    description: `A DataSF injury crash map for exploring recent records across San Francisco
    neighborhoods.`,
    href: '/sf-crash-map',
  },
  {
    title: 'Isometric Buenos Aires',
    description: `An isometric pixel-art map of every building in Buenos Aires, rendered from open
    cadastre, OpenStreetMap and street tree data.`,
    imgSrc: '/isometric-buenos-aires/og.jpg',
    href: '/isometric-buenos-aires',
  },
]

export default projectsData
