import type { Object3D, Vector3Tuple } from 'three';
import type { Assembly } from '../../src/assembly/assembly';
import type { InstalledPartId } from '../../src/catalog/component-catalog';

export type StageSelection =
  | [mode: 'assembly' | 'bench', detailId: undefined]
  | [mode: 'detail', detailId: InstalledPartId];

export type Point = { x: number; y: number };
export type Bounds = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left'>;
export type PartAnchor = Point & Bounds;

export interface StageProjection {
  width: number;
  height: number;
  anchor?: Point | PartAnchor | null;
  assemblyBounds?: Bounds | null;
  hover?: (Point & { id: InstalledPartId | 'toggle-lid' }) | null;
}

export interface StageListeners {
  project(projection: StageProjection): void;
  lidChange(open: boolean, cleared: boolean, moving: boolean): void;
  select(id: InstalledPartId, origin: HTMLCanvasElement): void;
}

interface InspectionView {
  part: {
    [K in keyof Assembly]: NonNullable<Assembly[K]> extends Object3D ? K : never
  }[keyof Assembly];
  target: Vector3Tuple;
  offset: Vector3Tuple;
  frame: HTMLElement;
  zoom?: number;
}

export type StageArguments = [
  ...StageSelection, label: string, listeners: StageListeners, inspectionView?: InspectionView,
];

export type Stage = NonNullable<ReturnType<typeof import('./stage').startStage>>;
