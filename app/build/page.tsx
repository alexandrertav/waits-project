import { pageTitle, requestLanguage } from '../request-language';
import { localizedBuildStages } from '../../src/build-guide/build-guide-pt';
import { localizedText } from '../../src/i18n/localized-text';
import CalibrationGuide from './calibration/calibration-guide';
import { isPageAvailable } from '../../src/routing/release-pages';

export const generateMetadata = () => pageTitle('Calibration guide', 'Guia de calibração');

export default async function CalibrationPage({ searchParams }: PageProps<'/build'>) {
  const language = await requestLanguage();
  const t = localizedText(language);
  const { step } = await searchParams;
  const entry = step === 'browser' || step === 'panel' ? step : 'wifi';
  const stages = isPageAvailable('/build/parts/')
    ? [...localizedBuildStages(language), { id: 'reference', title: t('Reference build', 'Montagem de referência') }]
    : [];
  return <>
    {stages.map(({ id, title }) => <a key={id} id={id} className="cal-legacy" href={'/build/parts/#' + id}>{title} · {t('Parts and tools', 'Peças e ferramentas')}</a>)}
    <CalibrationGuide language={language} entry={entry} key={entry} />
  </>;
}
