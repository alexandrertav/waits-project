import { renderBuildPartsList } from '../../../src/build-guide/build-pages';
import { pageTitle, requestLanguage } from '../../request-language';
import ReferencePage from '../../_components/reference-page';
import '../build.css';

export const generateMetadata = () => pageTitle('Parts and tools', 'Peças e ferramentas');

export default async function PartsListPage() {
  return <ReferencePage content={renderBuildPartsList(await requestLanguage())} className="build-page build-parts" current="/build/parts/" />;
}
