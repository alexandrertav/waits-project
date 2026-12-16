import { requestLanguage } from './request-language';
import './globals.css';
import './_components/glass/glass.css';
import RailStateProvider from './_components/rail-state';
import LocaleProvider from './locale';
import { languageTags } from '../src/i18n/languages';

export async function generateMetadata() {
  const language = await requestLanguage();
  return {
    title: 'WAITS Explorer',
    description: language === 'pt'
      ? 'Explore em 3D a unidade WAITS de monitoramento da qualidade da água.'
      : 'Explore the WAITS water-quality monitoring unit in 3D.',
  };
}

export default async function Layout({ children }: LayoutProps<'/'>) {
  const language = await requestLanguage();
  return <html lang={languageTags[language]}><body>
    <LocaleProvider initialLanguage={language}><RailStateProvider>{children}</RailStateProvider></LocaleProvider>
  </body></html>;
}
