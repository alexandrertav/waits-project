import Link from 'next/link';
import { useImperativeHandle, useLayoutEffect, useRef, type Ref, type RefObject } from 'react';
import type { explorerCopy } from '../explorer-copy';
import type { Stage, StageProjection } from './stage-types';
import type { PartText } from '../../src/catalog/parts-pt';
import { componentPath, type InstalledPart } from '../../src/catalog/component-catalog.ts';
import { CalloutLeader } from '../_components/callout-leader';
import { WaitsGlassIcons, WaitsGlassSurface } from '../_components/glass/waits-glass';
import { placePartCard } from './place-part-card';
import styles from './part-card.module.css';

export interface PartCardHandle {
  focus(): void;
}

interface PartCardProps {
  ref: Ref<PartCardHandle>;
  part: InstalledPart;
  text: Pick<PartText, 'name' | 'summary'>;
  category: string;
  copy: typeof explorerCopy.en;
  stage: Stage | null | undefined;
  rail: RefObject<HTMLElement | null>;
  projection: StageProjection;
  partsOpen: boolean;
  railExpanded: boolean;
  onClose(): void;
}

export default function PartCard({ ref, part, text, category, copy, stage, rail,
  projection, partsOpen, railExpanded, onClose }: PartCardProps) {
  const available = Boolean(stage);
  const anchor = projection.anchor && 'left' in projection.anchor ? projection.anchor : undefined;
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const detailsLink = useRef<HTMLAnchorElement>(null);
  const previewLabel = copy.previewCanvas(text.name);

  function focusInspection() {
    const target = preview.current?.querySelector('canvas') ?? detailsLink.current;
    target?.focus({ preventScroll: true });
  }

  useImperativeHandle(ref, () => ({ focus: focusInspection }), []);

  useLayoutEffect(() => {
    if (preview.current) return stage?.preview(preview.current, part.id, previewLabel);
  }, [stage, part.id, previewLabel]);

  useLayoutEffect(() => {
    if (available && panel.current && body.current && rail.current) {
      placePartCard(panel.current, body.current, rail.current, anchor, projection.assemblyBounds);
    }
  }, [available, rail, part.id, anchor, projection.assemblyBounds, projection.width, projection.height, partsOpen, railExpanded]);

  function locate() {
    stage?.locate(part.id);
    focusInspection();
  }

  return <div className={`${styles.callout} inspection-panel`} ref={panel} role="region" aria-label={copy.selectedComponent}
    data-parts-open={partsOpen || undefined} data-fallback={stage === null || undefined}>
    <WaitsGlassSurface preset="inspection" />
    {available && projection.anchor && <CalloutLeader />}
    <header className={styles.calloutHeading}>
      <div>
        <p className="eyebrow">{category}</p>
        <h2>{text.name}</h2>
      </div>
      <WaitsGlassIcons className={styles.calloutClose} items={[
        { label: copy.closeCallout, icon: '×', onClick: () => onClose() },
      ]} />
    </header>
    <div className={styles.calloutBody} ref={body} data-callout-body>
      {available && <div ref={preview} key={part.id} className={styles.modelPreview}>
        <span className={styles.previewHint} aria-hidden="true">{copy.dragToRotate}</span>
      </div>}
      <p>{text.summary}</p>
      <div className={styles.calloutActions}>
        <Link ref={detailsLink} className="action" href={'/' + componentPath(part)}>{copy.viewDetails}</Link>
        {available && !projection.anchor && <button type="button" onClick={locate}>{copy.locatePart}</button>}
      </div>
    </div>
  </div>;
}
