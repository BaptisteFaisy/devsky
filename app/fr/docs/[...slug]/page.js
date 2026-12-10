import { notFound } from 'next/navigation';
import DocPage from '../doc-page.js';
import { PAGES, findPage } from '../content/index.js';

export const dynamicParams = false;

export function generateStaticParams() {
  return PAGES.filter((page) => page.slug).map((page) => ({ slug: page.slug.split('/') }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = findPage((slug || []).join('/'));
  if (!page) return {};
  return { title: `${page.title} · Devsky`, description: page.desc };
}

export default async function DocsPage({ params }) {
  const { slug } = await params;
  const page = findPage((slug || []).join('/'));
  if (!page) notFound();
  return <DocPage page={page} />;
}
