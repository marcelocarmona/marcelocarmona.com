import { always, eventually, next } from '@antithesishq/bombadil'
import { extract } from '@antithesishq/bombadil/browser'

// Non-HTML responses (like the /<post>.md Markdown views) have no <title>.
const isHtml = extract((state) => state.document.contentType === 'text/html')
const title = extract((state) => state.document.title.trim())
const page = extract(
  (state) => `${state.window.performance.timeOrigin}:${state.window.location.pathname}`
)

// Allow a short gap while Next.js replaces the title during navigation.
// If the next snapshot is a different page or a reload, check its title separately.
export const hasDocumentTitle = always(() => {
  const currentPage = page.current

  return eventually(() => !isHtml.current || title.current !== '')
    .within(1, 'seconds')
    .or(next(() => page.current !== currentPage))
})
