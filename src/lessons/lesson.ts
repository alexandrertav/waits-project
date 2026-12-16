import type { ComponentId } from '../catalog/component-catalog';

export interface LessonStep {
  id: string;
  title: string;
  instruction: string;
  view?: string;
  parts: readonly ComponentId[];
}

export interface Lesson {
  path: string;
  title: string;
  objective: string;
  flow?: { label: string; caption?: string };
  steps: readonly LessonStep[];
}
