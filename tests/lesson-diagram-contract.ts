import { placementDiagram } from '../src/reference/placement-diagram';

// @ts-expect-error Diagrams can only highlight a known part.
placementDiagram('unknown-part');
