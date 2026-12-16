'use client';

import GlassIcons, { type GlassControl } from './react-bits/GlassIcons.jsx';
import GlassSurface from './react-bits/GlassSurface.jsx';

const surfacePresets = {
  chrome: {
    borderRadius: 28, backgroundOpacity: 0.18, borderWidth: 0.24, saturation: 1.12,
    blur: 3, distortionScale: -74, blueOffset: 3, displace: 0.6,
  },
  panel: {
    borderRadius: 22, backgroundOpacity: 0.24, borderWidth: 0.18, saturation: 1.08,
    blur: 4, distortionScale: -56, blueOffset: 2, displace: 0.8,
  },
  inspection: {
    borderRadius: 24, backgroundOpacity: 0.66, borderWidth: 0.12,
    blur: 4, distortionScale: -34, blueOffset: 2, displace: 1.2,
  },
};

export function WaitsGlassSurface({ preset = 'panel' }: { preset?: keyof typeof surfacePresets }) {
  return <GlassSurface
    className="waits-glass-surface"
    width="100%" height="100%"
    renderer="svg" tint="var(--glass-tint)"
    opacity={1} greenOffset={1}
    {...surfacePresets[preset]}
  />;
}

export function WaitsGlassIcons({ items, className = '' }: { items: GlassControl[]; className?: string }) {
  return <GlassIcons
    className={`waits-glass-icons ${className}`} items={items}
    webgl={false} filterBackdrop={false} plate="none" labels="none" intro={false}
    theme="light" size={34} gap={2} roundness={1} hover="press" parallax={0}
    tint="var(--glass-tint)" tintOpacity={0.14} iconColor="var(--glass-ink)"
  />;
}
