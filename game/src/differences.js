// Every difference Twinlight hides: where it sits in panel coordinates (596 x 448),
// how generous its click target is, and the line the game says when it is found.
// The scene painters in scenes.js read the same ids to draw the left and right twins.
export const DIFFERENCES = {
  harbor: [
    { id: 'sail-stripe', x: 292, y: 252, r: 34, label: 'The big sail changed its stripe colour.' },
    { id: 'gull', x: 492, y: 74, r: 28, label: 'One gull flew away.' },
    { id: 'lighthouse-window', x: 86, y: 150, r: 26, label: 'The lighthouse window went dark.' },
    { id: 'house-flag', x: 470, y: 196, r: 28, label: 'The harbour house swapped its flag.' },
    { id: 'cat', x: 150, y: 386, r: 32, label: 'The harbour cat changed its coat.' },
    { id: 'buoy', x: 516, y: 356, r: 30, label: 'The buoy repainted its stripes.' },
    { id: 'fish', x: 402, y: 330, r: 30, label: 'A fish leapt — or did it?' },
    { id: 'smoke', x: 392, y: 150, r: 30, label: 'A chimney lost its smoke ring.' },
  ],
  garden: [
    { id: 'lantern', x: 180, y: 128, r: 32, label: 'One lantern burns a different colour.' },
    { id: 'moon-star', x: 512, y: 66, r: 28, label: 'A star beside the moon blinked out.' },
    { id: 'awning', x: 118, y: 238, r: 34, label: 'The tea stall awning changed stripes.' },
    { id: 'balloons', x: 478, y: 178, r: 32, label: 'A balloon slipped its string.' },
    { id: 'fox-scarf', x: 318, y: 374, r: 32, label: 'The fox changed its scarf.' },
    { id: 'sign', x: 250, y: 222, r: 28, label: 'The garden sign grew a new symbol.' },
    { id: 'lily', x: 452, y: 392, r: 30, label: 'A pond lily opened its flower.' },
    { id: 'tulips', x: 76, y: 368, r: 30, label: 'The tulips changed colour.' },
    { id: 'fireflies', x: 392, y: 286, r: 30, label: 'The fireflies gathered elsewhere.' },
  ],
  observatory: [
    { id: 'telescope', x: 356, y: 168, r: 36, label: 'The telescope tilted to a new star.' },
    { id: 'planet-ring', x: 104, y: 82, r: 32, label: 'The ringed planet lost its ring.' },
    { id: 'constellation', x: 486, y: 92, r: 30, label: 'One constellation star is missing.' },
    { id: 'clock', x: 150, y: 238, r: 30, label: 'The tower clock tells a different time.' },
    { id: 'owl', x: 500, y: 300, r: 30, label: 'The owl closed its eyes.' },
    { id: 'aurora', x: 300, y: 58, r: 36, label: 'The aurora shifted its colours.' },
    { id: 'dome-window', x: 286, y: 258, r: 26, label: 'A dome window lit up.' },
    { id: 'comet', x: 196, y: 120, r: 32, label: 'The comet grew a longer tail.' },
    { id: 'wreath', x: 404, y: 368, r: 28, label: 'The observatory door lost its wreath.' },
    { id: 'pine-star', x: 64, y: 302, r: 28, label: 'The pine lost its star ornament.' },
  ],
};

export function differencesFor(levelId) {
  return DIFFERENCES[levelId] || [];
}

export function nearestDifference(differences, point, foundIds, hitRadius) {
  let best = null;
  let bestDistance = Infinity;
  for (const diff of differences) {
    if (foundIds.has(diff.id)) continue;
    const distance = Math.hypot(point.x - diff.x, point.y - diff.y);
    const reach = Math.max(diff.r, hitRadius);
    if (distance <= reach && distance < bestDistance) {
      best = diff;
      bestDistance = distance;
    }
  }
  return best;
}
