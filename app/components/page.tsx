import Explorer from '../_explorer/explorer';

export default async function ComponentsPage({ searchParams }: PageProps<'/components'>) {
  const { part } = await searchParams;
  return <Explorer key={String(part)} mode="bench" requested={part} />;
}
