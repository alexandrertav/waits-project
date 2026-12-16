import type { FacadeOutline } from './boathouse';

type Poster = { width: number; height: number; points: FacadeOutline };

// Facade vertices in the native pixels of the two fallback renders.
const desktop: Poster = {
  width: 1440, height: 900,
  points: [[1269,323],[1269,304],[1267,304],[1267,301],[1312,301],
    [1312,295],[1310,293],[1384,272],[1391,272],[1412,287],[1410,289],[1408,323]],
};
const portrait: Poster = {
  width: 390, height: 844,
  points: [[308,326],[308,316],[307,316],[307,314],[331,314],
    [331,310],[330,309],[367,299],[369,299],[379,306],[378,307],[378,326]],
};

export function posterOutline(width: number, height: number): FacadeOutline {
  const poster = width / height <= 17 / 20 ? portrait : desktop;
  const scale = Math.max(width / poster.width, height / poster.height);
  // Match the right-centered cover crop on .river-stage.
  const left = width - poster.width * scale;
  const top = (height - poster.height * scale) / 2;
  return poster.points.map(([x, y]) => [left + x * scale, top + y * scale]);
}
