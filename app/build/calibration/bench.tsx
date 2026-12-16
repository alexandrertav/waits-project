'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { probeOrder } from './references';
import { isArrival, type BenchPick, type Arrival } from './practice';
import type { BenchData, startBench } from './bench-model';
import type { GuideText } from './guide-copy';

type BenchProps = {
  data: BenchData;
  onPick: (target: BenchPick) => void;
  onArrival: (stage: Arrival) => void;
  t: GuideText;
};

export default function Bench({ data, onPick, onArrival, t }: BenchProps) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const model = useRef<ReturnType<typeof startBench> | null>(null);
  const callbacks = useRef({ onPick, onArrival });
  callbacks.current = { onPick, onArrival };
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    import('./bench-model').then(({ startBench }) => {
      if (!alive || !host.current) return;
      model.current = startBench(host.current, {
        pick: pick => callbacks.current.onPick(pick),
        arrived: stage => callbacks.current.onArrival(stage),
        lost: () => setReady(false),
      });
      setReady(true);
    }).catch(() => { if (alive) setReady(false); });
    return () => { alive = false; model.current?.dispose(); model.current = null; };
  }, []);
  useEffect(() => {
    if (ready) model.current?.update(data);
    else if (ready === false && isArrival(data.state.stage)) callbacks.current.onArrival(data.state.stage);
  }, [ready, data]);
  const { state, reference } = data;
  const { stage, mistake } = state;
  useEffect(() => {
    if (!mistake || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shake = world.current?.animate(
      [0, -5, 4, -3, 2, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })),
      { duration: 300, easing: 'ease-out' }
    );
    return () => shake?.cancel();
  }, [mistake]);
  const targets: BenchPick[] = stage === 'bottle' ? reference.bottles.map(item => ({ kind: 'bottle', value: item.label }))
    : stage === 'sensor' ? probeOrder.map(value => ({ kind: 'sensor', value }))
    : stage === 'return' ? [{ kind: 'slot', value: state.run.reference.active.label }] : [];
  return <div className="cal-world" ref={world} data-render={ready === true ? '3d' : ready === false ? 'poster' : 'loading'}>
    <div className="cal-stage" ref={host} role="img" aria-label={t('3D sender with fixed underside sensors, calibration jars and phone', 'Sender 3D com sensores fixos na base, potes de calibração e celular')} />
    {!ready && <img className="cal-poster" src="/calibration/bench.webp" alt={t('Calibration workbench', 'Bancada de calibração')} />}
    <div className="cal-targets">{targets.map((target, index) => <button key={target.kind + target.value}
      type="button" className="cal-target" data-pick-kind={target.kind} data-pick-value={target.value}
      aria-describedby={mistake?.value === target.value ? 'cal-pick-error' : undefined}
      style={{ '--target-index': index, '--target-count': targets.length } as CSSProperties}
      onClick={() => onPick(target)}
      aria-label={(target.kind === 'sensor' ? t('Sensor ', 'Sensor ') : target.kind === 'slot' ? t('Return jar ', 'Guardar pote ') : t('Jar ', 'Pote ')) + target.value}>
      <i aria-hidden="true" /><span>{target.kind === 'slot' ? t('Return here', 'Guardar aqui') : target.value}</span>
    </button>)}</div>
  </div>;
}
