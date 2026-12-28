import Image from './Image'
import Link from './Link'
import type { ProjectData } from '@/types/site'
import { cn } from '@/lib/utils/cn'

// One column below `md`, two above. Matches the card widths set by SectionContainer.
const imageSizes =
  '(min-width: 1280px) 496px, (min-width: 768px) 344px, (min-width: 576px) 512px, 100vw'

const Card = ({ title, description, imgSrc, href }: ProjectData) => (
  <div className="p-4 md:w-1/2" style={{ maxWidth: '544px' }}>
    <div
      className={cn('overflow-hidden rounded-lg border border-border bg-card', imgSrc && 'h-full')}
    >
      {imgSrc &&
        (href ? (
          <Link href={href} aria-label={`Link to ${title}`}>
            <Image
              alt={title}
              src={imgSrc}
              className="object-cover object-center md:h-36 lg:h-48"
              width={544}
              height={306}
              sizes={imageSizes}
            />
          </Link>
        ) : (
          <Image
            alt={title}
            src={imgSrc}
            className="object-cover object-center md:h-36 lg:h-48"
            width={544}
            height={306}
            sizes={imageSizes}
          />
        ))}
      <div className="p-6">
        <h2 className="mb-3 font-display text-2xl font-semibold leading-snug tracking-tight text-card-foreground">
          {href ? (
            <Link href={href} aria-label={`Link to ${title}`}>
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        <p className="mb-3 text-muted-foreground">{description}</p>
        {href && (
          <Link
            href={href}
            className="font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors duration-(--duration-ui) ease-(--ease-out-soft) hover:text-foreground"
            aria-label={`Link to ${title}`}
          >
            Learn more &rarr;
          </Link>
        )}
      </div>
    </div>
  </div>
)

export default Card
