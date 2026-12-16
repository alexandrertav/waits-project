import Explorer from './_explorer/explorer';
import RiverLanding from './river/landing';

export default async function ExplorePage({ searchParams }: PageProps<'/'>) {
  const { part, view } = await searchParams;
  if (!part && view !== 'assembly') return <RiverLanding />;
  return <Explorer key={String(part)} mode="assembly" requested={part} />;
}
