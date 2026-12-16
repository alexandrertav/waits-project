'use client';

import Link from 'next/link';
import ExplorerRail from '../_components/explorer-rail';
import PartCard, { type PartCardHandle } from './part-card';
import type { Stage, StageListeners, StageProjection, StageSelection } from './stage-types';
import '../_components/scene-layout.css';
import styles from './workbench.module.css';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import phPhoto from '../../assets/ezo-ph-bench.jpg';
import { benchIds, catalog, categories, exploreIds, type InstalledPart, type Part } from '../../src/catalog/component-catalog.ts';
import { placementDiagram } from '../../src/reference/placement-diagram';
import { startStage } from './stage';
import { useRailState } from '../_components/rail-state';
import { WaitsGlassIcons, WaitsGlassSurface } from '../_components/glass/waits-glass';
import { explorerCopy } from '../explorer-copy';
import { categoriesPt, partsPt, type PartText } from '../../src/catalog/parts-pt.ts';
import { useLocale } from '../locale';

type ExplorerProps =
  | { mode: 'assembly' | 'bench'; requested?: string | string[]; detail?: never; lessonLinks?: never }
  | { mode: 'detail'; detail: InstalledPart; lessonLinks?: { href: string; label: string }[]; requested?: never };

export default function Explorer({ mode, requested, detail, lessonLinks = [] }: ExplorerProps) {
  const { language } = useLocale();
  const copy = explorerCopy[language];
  const partText = (part: Part): PartText => language === 'pt' ? partsPt[part.id] : part;
  const categoryLabels = language === 'pt' ? categoriesPt : categories;
  const parts = mode === 'assembly' ? exploreIds : benchIds;
  const initialPart = mode === 'detail' ? null : parts.find(id => id === requested) ?? null;
  const [selected, setSelected] = useState(initialPart);
  const [open, setOpen] = useState(mode === 'assembly' && initialPart !== null && Boolean(catalog.get(initialPart)?.interior));
  const [lidMoving, setLidMoving] = useState(false);
  const [expanded] = useRailState();
  const [showParts, setShowParts] = useState(false);
  const [stage, setStage] = useState<Stage | null>();
  const available = stage != null;
  const [projection, setProjection] = useState<StageProjection>({ width: 0, height: 0 });
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const card = useRef<PartCardHandle>(null);
  const rail = useRef<HTMLElement>(null);
  const focusCallout = useRef(false);
  const chosen = selected && catalog.get(selected);
  const chosenText = chosen && partText(chosen);
  const detailText = detail && partText(detail);
  const shownParts = parts.map(id => catalog.get(id)).filter((part): part is InstalledPart =>
    part?.assembly === true && (mode === 'bench' || open || !part.interior));
  const label = mode === 'assembly' ? copy.assemblyTitle : mode === 'bench' ? copy.benchTitle : detailText?.name;
  const stageLabel = mode === 'assembly' ? copy.assemblyCanvas : copy.modelCanvas;

  function choose(part: InstalledPart, event: MouseEvent<HTMLButtonElement>) {
    const id = part.id;
    trigger.current = event.currentTarget;
    if (id === selected) {
      if (event.detail === 0) card.current?.focus();
      return;
    }
    focusCallout.current = event.detail === 0;
    setSelected(id);
    stage?.select(id);
    if (mode === 'bench' || part.view === 'underside') stage?.locate(id);
  }

  function dismiss(restoreFocus = true) {
    const origin = trigger.current;
    setSelected(null);
    stage?.select(null);
    if (restoreFocus) requestAnimationFrame(() => {
      const target = origin?.getClientRects().length ? origin : host.current?.querySelector('canvas');
      target?.focus({ preventScroll: true });
    });
  }

  function setLid(next: boolean) {
    if (stage) stage.setLid(next);
    else {
      setOpen(next);
      if (!next && chosen?.interior) dismiss(false);
    }
  }

  useEffect(() => {
    if (!host.current) return;
    const selection: StageSelection = mode === 'detail' ? [mode, detail.id] : [mode, undefined];
    const instance = startStage(host.current, ...selection, stageLabel, {
      project: setProjection,
      lidChange(next, cleared, moving) {
        setOpen(next);
        setLidMoving(moving);
        if (cleared) setSelected(null);
      },
      select(id, element) {
        trigger.current = element;
        setSelected(id);
        instance?.select(id);
        if (mode === 'bench') instance?.locate(id);
      },
    } satisfies StageListeners);
    setStage(instance);
    if (initialPart) {
      instance?.select(initialPart);
      instance?.locate(initialPart);
    }
    return () => instance?.dispose();
  }, [mode, detail?.id, initialPart, stageLabel]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selected && !event.defaultPrevented) dismiss();
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  useLayoutEffect(() => {
    if (focusCallout.current) {
      card.current?.focus();
      focusCallout.current = false;
    }
  }, [selected]);

  const hover = projection.hover;
  const hoveredPart = hover && hover.id !== 'toggle-lid' ? catalog.get(hover.id) : undefined;

  return <main className={`scene-layout ${styles.workbench}`} data-mode={mode} data-rail-expanded={expanded}
    data-fallback={stage === null || undefined} data-selected={chosen ? true : undefined}>
    <div className={styles.stage} ref={host} />
    <div className="scene-top" data-scene-controls>
      <ExplorerRail ref={rail} current={mode === 'assembly' ? '/?view=assembly' : '/components/'} />

      <header className={styles.sceneHeading} data-obstacle>
        <WaitsGlassSurface />
        <p>{mode === 'detail' ? categoryLabels[detail.category] : mode === 'bench' ? copy.hardware : copy.assembly}</p>
        <h1>{label}</h1>
        <span>{mode === 'detail' ? detail.model : mode === 'bench' ? `${benchIds.length} ${copy.models}`
          : open ? lidMoving ? copy.openingLid : copy.lidOpen : lidMoving ? copy.closingLid : copy.lidClosed}</span>
      </header>

      {available && <div className={styles.cameraControls} data-camera-controls role="group" aria-label={copy.modelControls} data-obstacle>
        <WaitsGlassSurface preset="chrome" />
        {mode === 'assembly' && <button type="button" onClick={() => setLid(!open)}>{open ? copy.closeLid : copy.openLid}</button>}
        {mode === 'assembly' && <button type="button" onClick={() => stage.viewProbes()}>{copy.viewProbes}</button>}
        <WaitsGlassIcons className={styles.modelIcons} items={[
          { label: copy.zoomIn, icon: '+', controlProps: { title: copy.zoomIn }, onClick: () => stage.zoom(1.2) },
          { label: copy.zoomOut, icon: '−', controlProps: { title: copy.zoomOut }, onClick: () => stage.zoom(1 / 1.2) },
        ]} />
        <button type="button" onClick={() => stage.orbit(0.48)}>{copy.rotate}</button>
        <button type="button" title={copy.resetView} aria-label={copy.resetView} onClick={() => { if (mode === 'bench') dismiss(false); stage.reset(); }}>{copy.reset}</button>
      </div>}
    </div>

    <div className={styles.sceneBottom} data-scene-controls>
      {mode !== 'detail' && <section className={`${styles.parts} inspection-panel`} aria-label={copy.partSelector} data-obstacle>
        <WaitsGlassSurface />
        <div className={styles.partsHeading}>
          <button type="button" aria-expanded={showParts} aria-controls="part-buttons" onClick={() => setShowParts(!showParts)}>
            {mode === 'assembly' ? copy.installedParts : copy.benchParts} <span aria-hidden="true">{showParts ? '−' : '+'}</span>
          </button>
          {chosenText && <span className={styles.selectionLabel}>{chosenText.name}</span>}
        </div>
        <div id="part-buttons" className={styles.partButtons} hidden={!showParts}>
          {shownParts.map(part => <button type="button" key={part.id} aria-pressed={selected === part.id} onClick={event => choose(part, event)}>
            {partText(part).name}
          </button>)}
        </div>
      </section>}

      {stage === null && <section className={`${styles.fallback} inspection-panel`} aria-labelledby="view-unavailable" data-obstacle>
        <WaitsGlassSurface preset="inspection" />
        <div className={styles.inspectionContent}>
          <h2 id="view-unavailable">{copy.unavailable}</h2>
          {mode !== 'detail' && <p>{copy.usePartsList}</p>}
          {mode === 'assembly' && <>
            <button type="button" onClick={() => setLid(!open)}>{open ? copy.hideInterior : copy.showInterior}</button>
            {open && <div className={styles.fallbackDiagram} dangerouslySetInnerHTML={{ __html: placementDiagram(selected ?? [], '/components/', language) }} />}
          </>}
        </div>
      </section>}

      {detail && detailText && <article className={`${styles.detail} inspection-panel`} data-obstacle>
        <WaitsGlassSurface preset="inspection" />
        <div className={styles.inspectionContent}>
          {detail.visual?.src && <img src={phPhoto.src} alt={detailText.photoAlt ?? detail.visual.alt} />}
          <h2>{copy.purpose}</h2>
          <p>{detailText.purpose}</p>
          <h2>{copy.evidence}</h2>
          <p>{detailText.evidence}</p>
          {detail.source?.[1]?.startsWith('https://') && <p><a href={detail.source[1]}>{detailText.sourceLabel ?? detail.source[0]}</a></p>}
          <div className={styles.detailActions}>
            {benchIds.some(id => id === detail.id) && <Link className="action" href={'/components/?part=' + detail.id}>{copy.showOnBench}</Link>}
            {detail.assembly && <Link className="action" href={'/?part=' + detail.id}>{copy.showInAssembly}</Link>}
          </div>
          {lessonLinks.map(({ href, label }) => <p key={href}><Link href={href}>{label}</Link></p>)}
        </div>
      </article>}
    </div>

    {hover && hover.id !== selected && <span className={styles.hoverLabel} data-hover-label style={{ left: Math.min(hover.x + 12, projection.width - 130), top: Math.max(8, hover.y - 38) }}>
      {hover.id === 'toggle-lid' ? (open ? copy.closeLid : copy.openLid) : hoveredPart && partText(hoveredPart).name}
    </span>}

    {chosen?.assembly && chosenText && <PartCard ref={card} part={chosen} text={chosenText} category={categoryLabels[chosen.category]}
      copy={copy} stage={stage} rail={rail} projection={projection}
      partsOpen={showParts} railExpanded={expanded} onClose={dismiss} />}

    <p className="sr-only" role="status">{chosenText ? copy.selection(chosenText.name) : copy.noSelection}</p>
  </main>;
}
