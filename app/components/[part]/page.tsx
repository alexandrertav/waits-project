import { notFound } from 'next/navigation';
import { requestLanguage } from '../../request-language';
import { partsPt } from '../../../src/catalog/parts-pt.ts';
import Explorer from '../../_explorer/explorer';
import { catalog, type Part } from '../../../src/catalog/component-catalog';
import ReferencePage from '../../_components/reference-page';
import { renderComponentDetail } from '../../../src/catalog/component-pages';
import { componentLessonLinks } from '../../../src/lessons/lesson-catalog';

const partsBySlug: ReadonlyMap<string, Part> = catalog;

export async function generateMetadata({ params }: PageProps<'/components/[part]'>) {
  const { part } = await params;
  const language = await requestLanguage();
  const detail = partsBySlug.get(part);
  return detail ? { title: `${language === 'pt' ? partsPt[detail.id].name : detail.name} | WAITS Explorer` } : {};
}

export default async function ComponentPage({ params }: PageProps<'/components/[part]'>) {
  const { part } = await params;
  const detail = partsBySlug.get(part);
  if (!detail) notFound();
  const language = await requestLanguage();
  if (detail.assembly) {
    return <Explorer key={part} mode="detail" detail={detail} lessonLinks={componentLessonLinks(detail.id, language)} />;
  }
  return <ReferencePage content={renderComponentDetail(detail, language)} section="/components/" />;
}
