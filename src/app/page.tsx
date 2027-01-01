import type { Metadata } from 'next';
import HomePage from '../components/HomePage';
import { buildHomeJsonLd, SITE_NAME, SITE_URL } from '../lib/seo';

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — Open-Source ISO 8583, EMV, HSM & PIN Engineering Tools`,
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function Page() {
  const jsonLd = buildHomeJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomePage />
    </>
  );
}
