export const draftSections = ['/about', '/lessons', '/build/parts'];

export function isPageAvailable(href: string) {
  if (process.env.NEXT_PUBLIC_PUBLISHED_ONLY !== 'true') return true;
  // Component evidence uses relative links from /components/[part]/.
  const { origin, pathname } = new URL(href, 'https://explorer.invalid/components/part/');
  if (origin !== 'https://explorer.invalid') return true;
  return !draftSections.some(section => pathname === section || pathname.startsWith(section + '/'));
}
