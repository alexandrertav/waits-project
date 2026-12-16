import { localizedText } from '../../src/i18n/localized-text';
import { localizedLessons } from '../../src/lessons/lesson-catalog';
import ReferencePage from '../_components/reference-page';
import { pageTitle, requestLanguage } from '../request-language';

export const generateMetadata = () => pageTitle('Lessons', 'Lições');

export default async function LessonLibraryPage() {
  const language = await requestLanguage();
  const t = localizedText(language);
  return <ReferencePage current="/lessons/">
    <div className="reference-content">
      <header className="detail-header"><h1>{t('Lessons', 'Lições')}</h1></header>
      <ul className="catalog-results" aria-label={t('Available lessons', 'Lições disponíveis')}>
        {localizedLessons(language).map(({ path, title, objective }) => <li key={path} className="catalog-card">
          <h2><a href={'../' + path}>{title}</a></h2>
          <p>{objective}</p>
        </li>)}
      </ul>
    </div>
  </ReferencePage>;
}
