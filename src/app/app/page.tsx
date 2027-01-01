import type { Metadata } from 'next';
import Dashboard from '../../components/Dashboard';
import { buildToolJsonLd, buildToolMetadata } from '../../lib/seo';

export const metadata: Metadata = buildToolMetadata('bitmap');

export default function WorkbenchRootPage() {
  const jsonLd = buildToolJsonLd('bitmap');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Dashboard initialToolId="bitmap" />
    </>
  );
}
