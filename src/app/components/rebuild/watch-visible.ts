/**
 * Calls `onChange` as `el` comes on and off screen (15% of it showing, the
 * reference `rv-b.js` threshold). Returns the cleanup.
 */
export function watchVisible(el: Element, onChange: (visible: boolean) => void): () => void {
  if (!('IntersectionObserver' in window)) {
    onChange(true)
    return () => {}
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => onChange(e.isIntersecting)), {
    threshold: 0.15,
  })
  io.observe(el)
  return () => io.disconnect()
}
