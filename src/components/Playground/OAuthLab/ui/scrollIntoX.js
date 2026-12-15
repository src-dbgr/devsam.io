// On narrow screens the diagram and the map scroll sideways. This keeps the
// part that matters for the current step in view.
export function centerX(wrap, el) {
  if (!wrap || !el || wrap.scrollWidth <= wrap.clientWidth) return;
  const w = wrap.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const target = wrap.scrollLeft + (r.left + r.width / 2) - (w.left + w.width / 2);
  // Instant on purpose: Chrome cancels concurrent smooth scrolls, and the diagram
  // already scrolls its rows smoothly at the same moment.
  wrap.scrollLeft = Math.max(0, target);
}
