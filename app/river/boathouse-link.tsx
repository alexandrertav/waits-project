import type { FacadeOutline } from './boathouse';

const name = 'Grêmio Náutico União';

export default function BoathouseLink({ outline }: { outline: FacadeOutline | null }) {
  if (!outline) return null;
  const path = 'M' + outline.map(point => point.join(',')).join('L') + 'Z';
  const right = Math.max(...outline.map(([x]) => x));
  const top = Math.min(...outline.map(([, y]) => y));

  return <div className="boathouse-link">
    <svg width="100%" height="100%">
      <a href="https://www.gnu.com.br/site/" target="_blank" rel="noopener" aria-label={name}>
        <path className="boathouse-shape" d={path} />
      </a>
    </svg>
    <span className="boathouse-label" aria-hidden="true"
      style={{ right: `max(8px, calc(100% - ${right}px))`, bottom: `calc(100% - ${top}px + 8px)` }}>
      {name}
    </span>
  </div>;
}
