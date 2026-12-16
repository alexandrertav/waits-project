'use client';

import '@fontsource-variable/instrument-sans';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import ExplorerRail from '../_components/explorer-rail';
import { explorerCopy } from '../explorer-copy';
import { useLocale } from '../locale';
import { useRailState } from '../_components/rail-state';
import { WaitsGlassSurface } from '../_components/glass/waits-glass';
import { mountRiver } from './scene';
import BoathouseLink from './boathouse-link';
import type { FacadeOutline } from './boathouse';
import '../_components/scene-layout.css';
import './river.css';

export default function RiverLanding(){
  const host = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const [outline, setOutline] = useState<FacadeOutline | null>(null);
  const [expanded]=useRailState();
  const { language, changeLanguage } = useLocale();
  const copy = explorerCopy[language];
  const nextLanguage = language === 'pt' ? 'en' : 'pt';
  useEffect(() => {
    if (host.current && sky.current) return mountRiver(host.current, sky.current, setOutline);
  }, []);
  return <main className="scene-layout river-landing" data-rail-expanded={expanded}>
    <div className="river-sky" ref={sky}/><span className="river-type" aria-hidden="true">WAITS</span>
    <div className="river-stage" ref={host} aria-hidden="true"/>
    <BoathouseLink outline={outline} />
    <div className="scene-top">
      <ExplorerRail current="/" />
      <header className="river-header">
        <div className="river-location"><i/><span>{copy.river} <span className="river-location-separator">/</span> Ilha do Pavão</span></div>
        <button type="button" className="river-language" aria-label={copy.changeLanguage}
          onClick={() => changeLanguage(nextLanguage)}>{nextLanguage.toUpperCase()}</button>
      </header>
    </div>
    <section className="river-intro">
      <WaitsGlassSurface preset="inspection" />
      <h1>{copy.introTitle}</h1>
      <p>{copy.intro}</p>
      <div className="river-actions">
        <Link className="river-primary" href="/?view=assembly">{copy.explore}</Link>
      </div>
    </section>
  </main>;
}
