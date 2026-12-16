// Props used by the WAITS adapter. The vendored surface accepts CSS dimensions as well as pixels.
import type { ReactElement } from 'react';

export default function GlassSurface(props: {
  className?: string;
  width?: number | string;
  height?: number | string;
  renderer?: 'svg';
  tint?: string;
  opacity?: number;
  greenOffset?: number;
  borderRadius?: number;
  backgroundOpacity?: number;
  borderWidth?: number;
  saturation?: number;
  blur?: number;
  distortionScale?: number;
  blueOffset?: number;
  displace?: number;
}): ReactElement;
