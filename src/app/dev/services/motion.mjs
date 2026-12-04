export function chapterAt(tops, line) {
  let current = 0;
  tops.forEach((top, index) => { if (top <= line) current = index; });
  return current;
}

export function scrollFraction(value, first, last) {
  if (last <= first) return 0;
  return Math.min(1, Math.max(0, (value - first) / (last - first)));
}

export function motionMode(reduce, wide) {
  return reduce ? 'static' : wide ? 'full' : 'compact';
}

export function sceneOffset(center, viewport, amplitude = 24) {
  return (scrollFraction(center, 0, viewport) * 2 - 1) * amplitude;
}
