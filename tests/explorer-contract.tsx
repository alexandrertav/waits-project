import Explorer from '../app/_explorer/explorer';
import type { Assembly } from '../src/assembly/assembly';
import { separateParts } from '../app/_explorer/workbench-models';
import { startStage } from '../app/_explorer/stage';
import type { StageListeners } from '../app/_explorer/stage-types';
import { phCircuit } from '../src/catalog/component-catalog';

<Explorer mode="assembly" requested={['ezo-ph', 'battery']} />;
<Explorer mode="bench" requested="ezo-ph" />;
<Explorer mode="detail" detail={phCircuit} />;
// @ts-expect-error A detail view needs its catalog part.
<Explorer mode="detail" />;

declare const assembly: Assembly;
separateParts(assembly, ['underside-probe-1', phCircuit.id]);
// @ts-expect-error The catalog documents the pH probe without assigning it to a fitting.
separateParts(assembly, ['probe-ph']);

declare const host: HTMLElement;
declare const listeners: StageListeners;
startStage(host, 'detail', phCircuit.id, 'pH', listeners);
startStage(host, 'assembly', undefined, 'Assembly', listeners, {
  part: 'base', target: [0, 0, 0], offset: [1, 1, 1], frame: host, zoom: 2,
});
// @ts-expect-error The scene needs the same part as its detail view.
startStage(host, 'detail', undefined, 'pH', listeners);

// @ts-expect-error Inspection views must refer to an object in the reference build.
startStage(host, 'assembly', undefined, 'Assembly', listeners, {
  part: 'missing-mesh', target: [0, 0, 0], offset: [1, 1, 1], frame: host,
});

// @ts-expect-error A documentary probe has no geometry for the detail stage.
startStage(host, 'detail', 'probe-ph', 'pH probe', listeners);
