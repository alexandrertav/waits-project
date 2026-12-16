import type { Language } from '../../../src/i18n/languages';
import type { localizedText } from '../../../src/i18n/localized-text';
import type { LessonStep } from '../../../src/lessons/lesson';
import { placementDiagram } from '../../../src/reference/placement-diagram';
import styles from './probe-fittings.module.css';

type Translate = ReturnType<typeof localizedText>;

function ProbeFittings({ t }: { t: Translate }) {
  return <div className="lesson-fitting-group" data-highlight>
    <div className={styles.fittings} aria-hidden="true">
      <i className={styles.redSleeved} />
      <i className={styles.shortGray} />
      <i className={styles.black} />
      <i className={styles.amber} />
    </div>
    {t('Four visible fittings and probe bodies', 'Quatro passantes visíveis e os corpos das sondas')}
  </div>;
}

export default function LessonDiagram({ step, language, t }: { step: LessonStep; language: Language; t: Translate }) {
  switch (step.id) {
    case 'closed-unit':
      return <div className="placement-diagram lesson-case">
        <div className="placement-lid"><span>{t('Lid', 'Tampa')}</span></div>
        <div className="placement-base">
          <span data-highlight>{t('Enclosure base', 'Base do gabinete')}</span>
          <div className="lesson-latches"><span>{t('Latch', 'Trava')}</span><span>{t('Latch', 'Trava')}</span></div>
        </div>
        <div className="lesson-handle">{t('Handle · front', 'Alça · frente')}</div>
      </div>;
    case 'panel-and-antenna':
      return <div className="placement-diagram lesson-case">
        <div className="placement-lid lesson-roof">
          <span data-highlight>{t('Antenna · rear edge', 'Antena · borda traseira')}</span>
          <div className="lesson-panel">{t('Solar panel', 'Painel solar')}</div>
          <span data-highlight>{t('Panel mounts', 'Suportes do painel')}</span>
        </div>
        <div className="lesson-handle">{t('Handle · front', 'Alça · frente')}</div>
      </div>;
    case 'underside-fittings':
      return <div className="placement-diagram lesson-case">
        <div className="placement-base"><span>{t('Enclosure base', 'Base do gabinete')}</span></div>
        <div className="lesson-underside">
          <span>{t('Side support', 'Suporte lateral')}</span>
          <ProbeFittings t={t} />
          <span>{t('Side support', 'Suporte lateral')}</span>
        </div>
      </div>;
    default:
      return <div dangerouslySetInnerHTML={{ __html: placementDiagram(step.parts, undefined, language) }} />;
  }
}
