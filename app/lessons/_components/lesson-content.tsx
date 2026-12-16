import type { Lesson } from '../../../src/lessons/lesson';
import type { Language } from '../../../src/i18n/languages';
import { documentedComponent, componentPath } from '../../../src/catalog/component-catalog.ts';
import { partsPt } from '../../../src/catalog/parts-pt.ts';
import { localizedText } from '../../../src/i18n/localized-text';
import LessonDiagram from './lesson-diagram';

export default function LessonContent({ lesson, language }: { lesson: Lesson; language: Language }) {
  const t = localizedText(language);
  const { title, objective, steps, flow } = lesson;
  return <div className="reference-content">
    <header className="detail-header"><h1>{title}</h1><p>{objective}</p></header>
    <div className="lesson-steps">
      {steps.map((step, index) => {
        const previous = steps[index - 1];
        const next = steps[index + 1];
        const relatedParts = step.parts.map(documentedComponent);
        return <section key={step.id} className="lesson-step" id={step.id} aria-labelledby={step.id + '-title'} tabIndex={-1}>
          <header className="lesson-step-header">
            <p>{t('Step', 'Passo')} {index + 1} {t('of', 'de')} {steps.length}</p>
            <h2 id={step.id + '-title'}>{step.title}</h2>
          </header>
          <div className="detail-content">
            {flow ? <figure>
              <ol className="signal-diagram lesson-flow" role="list" aria-label={flow.label}>
                {steps.map(item => <li key={item.id} aria-current={item === step ? 'step' : undefined}>{item.title}</li>)}
              </ol>
              {flow.caption && <figcaption>{flow.caption}</figcaption>}
            </figure> : <figure aria-label={step.view}>
              <LessonDiagram step={step} language={language} t={t} />
              <figcaption>{step.view}. {t('Placement is approximate.', 'As posições são aproximadas.')}</figcaption>
            </figure>}
            <div className="detail-copy">
              <p>{step.instruction}</p>
              <div>
                <h3>{t('Related components', 'Componentes relacionados')}</h3>
                <ul className="fallback-parts">
                  {relatedParts.map(part => <li key={part.id}>
                    <a href={'../../' + componentPath(part)}>{t(part.name, partsPt[part.id]?.name)}</a>
                  </li>)}
                </ul>
              </div>
            </div>
          </div>
          <nav className="lesson-pagination" aria-label={t('Previous and next steps', 'Passos anterior e seguinte')}>
            {previous && <a className="action-link" href={'#' + previous.id}>{t('Previous step', 'Passo anterior')}</a>}
            {next && <a className="action-link" href={'#' + next.id}>{t('Next step', 'Próximo passo')}</a>}
          </nav>
          <nav className="lesson-step-list" aria-label={t('Lesson steps', 'Passos da lição')}>
            <ol>{steps.map((item, itemIndex) => <li key={item.id}>
              <a href={'#' + item.id} aria-current={item === step ? 'step' : undefined}>{itemIndex + 1}. {item.title}</a>
            </li>)}</ol>
          </nav>
        </section>;
      })}
    </div>
    <footer className="site-footer"><a href="../../about/#references">{t('Prototype and diagram sources', 'Fontes do protótipo e dos diagramas')}</a></footer>
  </div>;
}
