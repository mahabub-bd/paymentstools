import { ImageResponse } from 'next/og';
import { menuItems, TOOL_CATEGORIES } from '../../../data';
import { getToolTheory } from '../../../data/toolTheory';
import { CATEGORY_SEO, findMenuItem, TOOL_SEO_OVERRIDES } from '../../../lib/seo';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return menuItems.map((item) => ({ tool: item.id }));
}

export default async function ToolOpenGraphImage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool } = await params;
  const item = findMenuItem(tool);
  const category = item ? TOOL_CATEGORIES[item.category] : TOOL_CATEGORIES.iso8583;
  const catSeo = item ? CATEGORY_SEO[item.category] : CATEGORY_SEO.iso8583;
  const override = item ? TOOL_SEO_OVERRIDES[item.id] : undefined;
  const theory = item ? getToolTheory(item.id, item.category) : null;

  const heading = item?.label || 'Payment Workbench';
  const subtitle = override?.description || item?.description || 'Open-source payment engineering tool';
  const standard = theory?.standard || `${category.label} · 100% Browser-Based`;
  const accent = catSeo.accent;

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
          background: 'linear-gradient(135deg, #070B14 0%, #0F172A 60%, #111827 100%)',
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
                background: accent,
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
                paybench.dev/app/{item?.id || 'bitmap'}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.08)',
              border: `1px solid ${accent}`,
              color: '#E2E8F0',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            {category.label}
            {item?.group ? ` · ${item.group}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              maxWidth: '1020px',
            }}
          >
            {heading}
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#CBD5E1',
              maxWidth: '980px',
              lineHeight: 1.4,
            }}
          >
            {subtitle.length > 155 ? `${subtitle.slice(0, 152)}...` : subtitle}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              padding: '10px 18px',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#7DD3FC',
              fontSize: '17px',
              fontWeight: 600,
            }}
          >
            {standard.length > 68 ? `${standard.slice(0, 65)}...` : standard}
          </div>
          <span style={{ fontSize: '18px', color: '#34D399', fontWeight: 700 }}>
            Free · Open Source · Runs Locally
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
