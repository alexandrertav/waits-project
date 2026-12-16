import { useEffect, useState, type RefObject } from 'react';
import { placeLeader } from '../../_components/callout-leader';

import type { PhoneEntry } from './guide-copy';
import type { Screen } from './practice';

// Controls inside the sender frame use its unscaled viewport coordinates.
export function usePhonePointer(active: boolean, entry: PhoneEntry, screen: Screen, phoneRef: RefObject<HTMLElement | null>, cardRef: RefObject<HTMLElement | null>) {
  const [cue, setCue] = useState<'up' | 'down' | 'target' | null>(null);
  useEffect(() => {
    if (!active) {
      setCue(null);
      return;
    }
    const phone = phoneRef.current;
    const card = cardRef.current;
    if (!phone || !card) return;
    const frame = phone.querySelector('iframe');
    const doc = frame?.contentDocument;
    const root = frame ? doc : phone;
    let request = 0;
    const draw = () => {
      if (!root || getComputedStyle(phone).visibility !== 'visible') {
        setCue(null);
        return;
      }
      const viewport = (frame || phone).getBoundingClientRect();
      const box = card.getBoundingClientRect();
      const fromRight = box.left >= viewport.right;
      const scale = frame ? viewport.width / frame.clientWidth : 1;
      const targets = Array.from(root.querySelectorAll('[data-cal-cue]'), item => {
        const rect = item.getBoundingClientRect();
        const edge = fromRight ? rect.right : rect.left;
        return {
          x: frame ? viewport.left + edge * scale : edge,
          y: frame ? viewport.top + (rect.top + rect.height / 2) * scale : rect.top + rect.height / 2,
        };
      });
      const target = targets.find(({ y }) => y >= viewport.top && y <= viewport.bottom);
      if (!target) {
        setCue(!targets.length ? null : targets[0].y < viewport.top ? 'up' : 'down');
        return;
      }
      placeLeader(card, target.x - box.left, target.y - box.top);
      setCue('target');
    }
    function schedule() {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(draw);
    }
    const sizes = new ResizeObserver(schedule);
    for (const element of [phone, card, doc?.body]) if (element) sizes.observe(element);
    const changes = new MutationObserver(schedule);
    changes.observe(phone, { attributes: true, attributeFilter: ['style', 'data-aligned'] });
    if (doc?.body) changes.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-cal-cue'] });
    root?.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(request);
      sizes.disconnect();
      changes.disconnect();
      root?.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [active, entry, screen, phoneRef, cardRef]);
  return cue;
}
