import { useLayoutEffect } from 'react'

// The public website and the portal each bring their own global CSS
// (the website's styles.css and the portal's Tailwind). Loading both at once would let
// one restyle the other, so each part adds its stylesheet while it is on screen
// and removes it when the visitor moves to the other part.
export default function useScopedStyle(css, name) {
  useLayoutEffect(() => {
    const tag = document.createElement('style')
    tag.dataset.scope = name
    tag.textContent = css
    document.head.appendChild(tag)
    document.documentElement.dataset.area = name
    return () => {
      tag.remove()
      if (document.documentElement.dataset.area === name) delete document.documentElement.dataset.area
    }
  }, [css, name])
}