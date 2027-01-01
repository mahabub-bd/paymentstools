import { ImageResponse } from 'next/og';
import { TOOL_CATEGORIES } from '../../../data';
import {
  CATEGORY_SEO,
  getToolsByCategory,
  isCategoryId,
  type CategoryId,
} from '../../../lib/seo';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return (Object.keys(TOOL_CATEGORIES) as CategoryId[]).map((category) => ({ category }));
}

export default async function CategoryOpenGraphImage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const catId: CategoryId = isCategoryId(category) ? category : 'iso8583';
  const catMeta = TOOL_CATEGORIES[catId];
  const catSeo = CATEGORY_SEO[catId];
  const tools = getToolsByCategory(catId);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 70px',
          background: 'linear-gradient(135deg, #070B14 0%, #0F172A 60%, #0C1E35 100%)',
          color: '#F8FAFC',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: catSeo.accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 800,
                color: '#FFFFFF',
              }}
            >
              PW
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '24px', fontWeight: 800 }}>Payment Workbench</span>
              <span style={{ fontSize: '16px', color: '#94A3B8', fontWeight: 600 }}>
                paybench.dev/category/{catId}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.08)',
              border: `1px solid ${catSeo.accent}`,
              color: '#E2E8F0',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            {catMeta.label} · {tools.length} Tools
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              fontSize: '54px',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              maxWidth: '1020px',
            }}
          >
            {catSeo.headline}
          </div>
          <div style={{ fontSize: '23px', color: '#CBD5E1', maxWidth: '980px', lineHeight: 1.4 }}>
            {catSeo.description.length > 160
              ? `${catSeo.description.slice(0, 157)}...`
              : catSeo.description}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {tools.slice(0, 5).map((t) => (
            <div
              key={t.id}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#E2E8F0',
                fontSize: '16px',
                fontWeight: 600,
              }}
            >
              {t.label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
