import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Dashboard from '../../../components/Dashboard';
import { menuItems } from '../../../data';
import { buildToolJsonLd, buildToolMetadata, findMenuItem } from '../../../lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return menuItems.map((item) => ({ tool: item.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool } = await params;
  return buildToolMetadata(tool);
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool } = await params;
  const item = findMenuItem(tool);
  if (!item) {
    notFound();
  }

  const jsonLd = buildToolJsonLd(item.id);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Dashboard initialToolId={item.id} />
    </>
  );
}
