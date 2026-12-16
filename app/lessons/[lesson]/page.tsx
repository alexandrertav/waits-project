import type { Language } from '../../../src/i18n/languages';
import { notFound } from 'next/navigation';
import { requestLanguage } from '../../request-language';
import { lessons, localizedLessons } from '../../../src/lessons/lesson-catalog';
import LessonContent from '../_components/lesson-content';
import ReferencePage from '../../_components/reference-page';
import '../lesson.css';

function getLesson(slug: string, language: Language) {
  const lesson = localizedLessons(language).find(item => item.path === `lessons/${slug}/`);
  if (!lesson) notFound();
  return lesson;
}

export function generateStaticParams() {
  return lessons.map(({ path }) => ({ lesson: path.split('/')[1] }));
}

export async function generateMetadata({ params }: PageProps<'/lessons/[lesson]'>) {
  const { title } = getLesson((await params).lesson, await requestLanguage());
  return { title: `${title} | WAITS Explorer` };
}

export default async function LessonPage({ params }: PageProps<'/lessons/[lesson]'>) {
  const language = await requestLanguage();
  return <ReferencePage section="/lessons/">
    <LessonContent lesson={getLesson((await params).lesson, language)} language={language} />
  </ReferencePage>;
}
