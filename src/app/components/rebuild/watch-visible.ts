/**
 * Calls `onChange` as `el` comes on and off screen: by default once 15% of it
 * shows (the reference `rv-b.js` threshold). Returns the cleanup.
 */
export function watchVisible(el: Element, onChange: (visible: boolean) => void, threshold = 0.15): () => void {
  if (!('IntersectionObserver' in window)) {
    onChange(true)
    return () => {}
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => onChange(e.isIntersecting)), {
    threshold,
  })
  io.observe(el)
  return () => io.disconnect()
}
