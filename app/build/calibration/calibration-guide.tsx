'use client';
import { useEffect, useReducer, useRef, useState } from 'react';
import ExplorerRail from '../../_components/explorer-rail';
import { CalloutLeader } from '../../_components/callout-leader';
import { WaitsGlassSurface } from '../../_components/glass/waits-glass';
import { localizedText } from '../../../src/i18n/localized-text';
import { references } from './references';
import type { Language } from '../../../src/i18n/languages';
import { panelMessage, type GuideMessage } from './panel-messages';
import { guideSteps, type PhoneEntry } from './guide-copy';
import { advance, initialPractice, practiceSensor, type Arrival } from './practice';
import { promptContext, promptFor } from './prompt';
import { usePhonePointer } from './phone-pointer';
import Bench from './bench';
import './calibration.css';

export default function CalibrationGuide({ language, entry: initialEntry }: { language: Language; entry: PhoneEntry }) {
  const t = localizedText(language);
  const frame = useRef<HTMLIFrameElement>(null);
  const phone = useRef<HTMLElement>(null);
  const card = useRef<HTMLElement>(null);
  const [entry, setEntry] = useState(initialEntry);
  const [session, setSession] = useState(0);
  const [state, dispatch] = useReducer(advance, initialPractice);
  const { stage, screen, run } = state;
  const cue = usePhonePointer(stage === 'phone', entry, screen, phone, card);
  const reference = run?.reference || references(screen.sensor, screen.selected, t);
  const sensor = practiceSensor(state);
  function send(message: GuideMessage) { frame.current?.contentWindow?.postMessage(message, location.origin); }
  useEffect(() => {
    const localize = localizedText(language);
    function receive(event: MessageEvent<unknown>) {
      const sender = frame.current?.contentWindow;
      if (!sender || event.source !== sender || event.origin !== location.origin) return;
      const msg = panelMessage(event.data);
      if (msg?.type === 'sender-screen') dispatch({ type: 'screen', screen: msg, reference: references(msg.sensor, msg.selected, localize) });
      if (msg?.type === 'sender-result-action') dispatch({ type: 'result', exit: msg.exit });
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [language]);
  useEffect(() => {
    if (stage !== 'released') return;
    if (state.exit) send({ type: 'release-result', exit: state.exit });
    dispatch({ type: 'resume' });
  }, [stage, state.exit]);
  function arrived(which: Arrival) {
    if (which !== stage) return;
    if (state.stage === 'attach') {
      send({ type: 'prepare-probe', selected: state.run.selected });
      dispatch({ type: 'attached' });
    } else dispatch({ type: which === 'pickup' ? 'lifted' : 'returned' });
  }
  function start() {
    if (stage !== 'ready') {
      setEntry('panel');
      setSession(id => id + 1);
    }
    dispatch({ type: 'start' });
  }
  const [title, instruction] = promptFor(state, entry, reference, t);
  const context = promptContext(state, entry, t);
  return <main className="cal-guide" data-stage={stage}>
    <Bench data={{ state, reference }}
      t={t} onArrival={arrived} onPick={pick => dispatch({ type: 'pick', ...pick })} />
    <ExplorerRail current="/build/" />
    <header className="cal-heading"><span>WAITS</span><i aria-hidden="true" /><h1>{t('Calibration guide', 'Guia de calibração')}</h1></header>
    <details className="cal-manual"><summary aria-label={t('Read the full procedure', 'Ler o procedimento completo')}><span aria-hidden="true">?</span><b>{t('Procedure', 'Procedimento')}</b></summary>
      <article><h2>{t('Calibration procedure', 'Procedimento de calibração')}</h2>
        <ol>{guideSteps(t).map(([id, name, body]) => <li key={id} id={'guide-' + id}><strong>{name}</strong><p>{body}</p>
          {id === 'fit' && <img loading="lazy" src="/calibration/immersed.webp" alt={t('Reference jar fitted around the pH sensor beneath the case', 'Pote de referência encaixado no sensor de pH sob a caixa')} />}
          {id === 'observe' && <img className="cal-manual-phone" loading="lazy" src="/calibration/phone.webp" alt={t('Stabilized reading on the phone', 'Leitura estabilizada no celular')} />}
        </li>)}</ol>
        <a href="https://github.com/alexandrertav/WAITS/blob/HEAD/docs/calibracao.md">{t('Sender operating guide', 'Guia de operação do sender')}</a>
      </article>
    </details>
    <section className="cal-phone-area" ref={phone} inert={stage !== 'phone'} aria-hidden={stage !== 'phone'} aria-label={t('Interactive phone', 'Celular interativo')}>
      <div className="cal-handset"><div className="cal-status" aria-hidden="true"><span>09:41</span><i /><span>▮▮▮ ▰</span></div>
        {entry === 'wifi' ? <div className="cal-os"><small>{t('Settings', 'Ajustes')}</small><h2>Wi-Fi</h2>
          <div className="cal-wifi-switch">Wi-Fi <i /></div><h3>{t('Available networks', 'Redes disponíveis')}</h3>
          <button className="cal-network" data-cal-cue="" onClick={() => setEntry('browser')}>WAITS-ESP32</button></div>
        : entry === 'browser' ? <div className="cal-os"><small>Wi-Fi · WAITS-ESP32</small><h2>{t('Browser', 'Navegador')}</h2>
          <div className="cal-address">http://192.168.4.1/</div><button className="cal-action" data-cal-cue="" onClick={() => setEntry('panel')}>{t('Open address', 'Abrir endereço')}</button></div>
        : <iframe key={session} ref={frame} src="/sender-panel/index.html" title={t('Sender calibration dashboard', 'Painel de calibração do sender')}
          onLoad={() => send({ type: 'sync' })} />}
        <div className="cal-home" aria-hidden="true"><i /></div>
      </div>
    </section>
    <section className="cal-prompt inspection-panel" ref={card} aria-labelledby="cal-prompt-title">
      <WaitsGlassSurface preset="inspection" />
      {stage === 'phone' && cue === 'target' && <CalloutLeader />}
      <div aria-live="polite" aria-atomic="true">
        {context.label && <div className="cal-step"><span className="eyebrow">{context.label}</span>{context.sensor && <span>Sensor {context.sensor}</span>}</div>}
        <h2 id="cal-prompt-title">{title}</h2>{instruction && <p>{instruction}</p>}
        {stage === 'phone' && (cue === 'down' || cue === 'up') && <small className="cal-scroll-hint">{cue === 'down' ? t('Scroll down on the phone', 'Role para baixo no celular') : t('Scroll up on the phone', 'Role para cima no celular')}</small>}
        {state.mistake && <p className="cal-mistake" key={state.mistake.attempt} id="cal-pick-error">{stage === 'bottle' ? t('You picked ', 'Você pegou ') + state.mistake.value + t('. Choose the jar labelled ', '. Escolha o pote com o rótulo ') + state.run.reference.active.label + '.' : t('You touched ', 'Você tocou em ') + state.mistake.value + t('. Choose sensor ', '. Escolha o sensor ') + sensor + '.'}</p>}
      </div>
      {(stage === 'ready' || stage === 'done') &&
        <button className="action" onClick={start}>{stage === 'ready' ? t('Calibrate', 'Calibrar') : t('Calibrate another sensor', 'Calibrar outro sensor')}</button>}
    </section>
  </main>;
}
