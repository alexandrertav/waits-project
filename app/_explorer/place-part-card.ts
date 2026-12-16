import { placeLeader } from '../_components/callout-leader';

import type { Bounds, PartAnchor } from './stage-types';

export function placePartCard(
  panel: HTMLDivElement, body: HTMLDivElement, rail: HTMLElement,
  anchor: PartAnchor | null | undefined, assemblyBounds: Bounds | null | undefined,
) {
  const parent = panel.parentElement;
  if (!parent) return;
  const viewport = parent.getBoundingClientRect();
  const obstacles = [...parent.querySelectorAll('[data-obstacle]')].map(element => element.getBoundingClientRect());
  const preferBesideModel = getComputedStyle(rail).position === 'absolute';
  const chromeHeight = panel.offsetHeight - body.clientHeight;
  const width = panel.offsetWidth;
  const height = chromeHeight + body.scrollHeight;
  const gap = 12;
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  const candidates: [number, number, 'side' | 'vertical'][] = anchor ? [
    [anchor.right + gap, anchor.y - height * 0.35, 'side'],
    [anchor.left - width - gap, anchor.y - height * 0.35, 'side'],
    [anchor.x - width / 2, anchor.bottom + gap, 'vertical'],
    [anchor.x - width / 2, anchor.top - height - gap, 'vertical'],
    [anchor.right + gap, gap, 'side'],
    [anchor.left - width - gap, gap, 'side'],
  ] : [];
  const positions: [number, number][] = candidates.map(([left, top, direction]) => [
    direction === 'vertical' ? clamp(left, gap, viewport.width - width - gap) : left,
    direction === 'side' ? clamp(top, gap, viewport.height - height - gap) : top,
  ]);
  if (anchor && assemblyBounds && preferBesideModel) {
    const middle = clamp(anchor.y - height * 0.42, gap, viewport.height - height - gap);
    positions.push([assemblyBounds.left - width - gap, middle], [assemblyBounds.right + gap, middle]);
  }
  const leftEdge = gap;
  const rightEdge = viewport.width - width - gap;
  const bottomEdge = viewport.height - height - gap;
  const centeredX = anchor ? clamp(anchor.x - width / 2, leftEdge, rightEdge) : rightEdge;
  const columns = new Set([leftEdge, centeredX, rightEdge]);
  for (const box of obstacles) {
    for (const x of [box.right + gap, box.left - width - gap]) {
      columns.add(x);
      positions.push([x, gap], [x, bottomEdge]);
    }
    for (const x of [leftEdge, centeredX, rightEdge]) {
      positions.push([x, box.bottom + gap], [x, box.top - height - gap]);
    }
  }
  positions.push([rightEdge, gap], [rightEdge, bottomEdge], [leftEdge, bottomEdge], [leftEdge, gap]);
  const valid = ([x, y]: [number, number]) => x >= leftEdge && y >= gap && x <= rightEdge && y <= bottomEdge;
  const overlap = (x: number, y: number, box: Bounds) => Math.max(0, Math.min(x + width, box.right) - Math.max(x, box.left)) *
    Math.max(0, Math.min(y + height, box.bottom) - Math.max(y, box.top));
  const ranked = positions.filter(valid).map(([x, y]) => {
    const distance = anchor ? Math.hypot(anchor.x - clamp(anchor.x, x, x + width), anchor.y - clamp(anchor.y, y, y + height)) : 0;
    const controlsOverlap = obstacles.reduce((total, box) => total + overlap(x, y, box), 0);
    const modelOverlap = (anchor ? overlap(x, y, anchor) : 0) +
      (assemblyBounds && preferBesideModel ? overlap(x, y, assemblyBounds) : 0);
    return { x, y, controlsOverlap, score: distance + modelOverlap };
  });
  ranked.sort((a, b) => a.controlsOverlap - b.controlsOverlap || a.score - b.score);
  const best = ranked[0];
  let placement: { x: number; y: number } = best ?? { x: leftEdge, y: Math.max(gap, bottomEdge) };
  let bodyHeight;
  if (!best || best.controlsOverlap > 0) {
    // Fit the scrollable body into a clear slot while keeping the heading and Close button visible.
    const slots = [];
    const ordered = [...obstacles].sort((a, b) => a.top - b.top);
    for (const x of columns) {
      if (x < leftEdge || x > rightEdge) continue;
      let top = gap;
      for (const box of ordered) {
        if (x >= box.right || x + width <= box.left) continue;
        if (top < box.top) slots.push({ x, y: top, height: box.top - top });
        top = Math.max(top, box.bottom);
      }
      slots.push({ x, y: top, height: viewport.height - gap - top });
    }
    const slot = slots.sort((a, b) => b.height - a.height)[0];
    if (slot && slot.height >= chromeHeight + 44) {
      placement = slot;
      bodyHeight = Math.min(body.scrollHeight, Math.floor(slot.height - chromeHeight));
    }
  }
  body.toggleAttribute('data-scroll', bodyHeight !== undefined);
  if (bodyHeight === undefined) body.style.removeProperty('max-height');
  else body.style.maxHeight = bodyHeight + 'px';
  const { x, y } = placement;
  panel.style.left = x + 'px';
  panel.style.top = y + 'px';
  if (anchor) placeLeader(panel, anchor.x - x, anchor.y - y);
}
