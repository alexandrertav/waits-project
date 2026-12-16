// Props used by the WAITS adapter. The vendored JavaScript defaults items to an empty array.
import type { AriaAttributes, ReactElement, ReactNode } from 'react';
import type Link from 'next/link';

export type GlassControl = {
  id?: string;
  label: string;
  icon: ReactNode;
  content?: ReactNode;
  className?: string;
  controlProps?: AriaAttributes & { title?: string };
} & (
  | { href: string; as: typeof Link; onClick?: never }
  | { href?: never; as?: never; onClick: () => void }
);

export default function GlassIcons(props: {
  items: GlassControl[];
  className?: string;
  webgl?: boolean;
  filterBackdrop?: boolean;
  plate?: 'none';
  labels?: 'none';
  intro?: boolean;
  theme?: 'light';
  size?: number;
  gap?: number;
  roundness?: number;
  hover?: 'press';
  parallax?: number;
  tint?: string;
  tintOpacity?: number;
  iconColor?: string;
}): ReactElement;
