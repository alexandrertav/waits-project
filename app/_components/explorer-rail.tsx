'use client';

import Link from 'next/link';
import { useRailState } from './rail-state';
import { WaitsGlassIcons, WaitsGlassSurface } from './glass/waits-glass';
import { explorerCopy } from '../explorer-copy';
import { useLocale } from '../locale';
import { isPageAvailable } from '../../src/routing/release-pages';
import './navigation.css';

const destinations = ([
  { key: 'home', href: '/', path: 'm2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9' },
  { key: 'explore', href: '/?view=assembly', path: 'm20 4-5.5 11L4 20l5.5-11L20 4ZM9.5 9l5 6' },
  { key: 'components', href: '/components/', path: 'M6 6h12v12H6z M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4' },
  { key: 'lessons', href: '/lessons/', path: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14' },
  { key: 'buildTutorial', href: '/build/', path: 'M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10' },
  { key: 'partsList', href: '/build/parts/', path: 'M5 5h3v3H5zm0 10h3v3H5z M12 6.5h8M12 16.5h8' },
  { key: 'about', href: '/about/', path: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-8v.15' },
] as const).filter(({ href }) => isPageAvailable(href));

function DestinationIcon({ path }: { path: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>;
}

type Destination = (typeof destinations)[number]['href'];
export type NavigationLocation = { current?: Destination; section?: Destination };
type ExplorerRailProps = NavigationLocation & { ref?: React.Ref<HTMLElement> };

export default function ExplorerRail({ current, section, ref }: ExplorerRailProps) {
  const [expanded, setExpanded] = useRailState();
  const { language } = useLocale();
  const copy = explorerCopy[language];
  return <aside ref={ref} className="rail" lang={language} data-expanded={expanded} data-obstacle>
    <WaitsGlassSurface preset="chrome" />
    <WaitsGlassIcons items={[{
      icon: 'W',
      label: expanded ? copy.collapseNavigation : copy.expandNavigation,
      className: 'rail-toggle',
      controlProps: { 'aria-expanded': expanded, 'aria-controls': 'explorer-nav' },
      onClick: () => setExpanded(current => !current),
    }]} />
    <nav id="explorer-nav" aria-label={copy.navigation}>
      <WaitsGlassIcons items={destinations.map(({ key, href, path }) => ({
        href, id: key, label: copy[key], icon: <DestinationIcon path={path} />,
        as: Link,
        controlProps: {
          title: copy[key], 'aria-current': href === current ? 'page' : href === section ? 'location' : undefined,
        },
        content: <span className="rail-label">{copy[key]}</span>,
      }))} />
    </nav>
  </aside>;
}
