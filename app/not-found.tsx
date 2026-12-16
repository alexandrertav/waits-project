import ReferencePage from './_components/reference-page';
import { requestLanguage } from './request-language';

export default async function NotFound() {
  return <ReferencePage><h1>{await requestLanguage() === 'pt' ? 'Página não encontrada' : 'Page not found'}</h1></ReferencePage>;
}
