import { ImageResponse } from 'next/og';
import { menuItems, TOOL_CATEGORIES } from '../data';

export const alt = 'Payment Workbench — Open-Source ISO 8583, EMV, HSM & PIN Engineering Tools';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const categoryCount = Object.keys(TOOL_CATEGORIES).length;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #070B14 0%, #0F172A 55%, #0C2340 100%)',
          color: '#F8FAFC',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                fontWeight: 800,
                color: '#FFFFFF',
              }}
            >
              PW
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Payment Workbench
              </span>
              <span style={{ fontSize: '18px', color: '#38BDF8', fontWeight: 600 }}>
                paybench.dev
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 20px',
              borderRadius: '999px',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: 'rgba(14, 165, 233, 0.14)',
              color: '#7DD3FC',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            {menuItems.length} Open-Source Tools · {categoryCount} Categories
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: '56px',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              maxWidth: '980px',
            }}
          >
            ISO 8583, EMV, HSM &amp; PIN Engineering Tools in Your Browser
          </div>
          <div style={{ fontSize: '24px', color: '#94A3B8', maxWidth: '940px', lineHeight: 1.4 }}>
            DE 55 Chip Inspector · ISO 8583 Parser &amp; Diff · Visa PVV · PIN Block (Fmt 0/1/3/4 AES) · DUKPT · TR-31 · 3DS 2.x · BanglaQR
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            {['ISO 8583', 'EMV / DE 55', 'Crypto & HSM', 'PIN & PVV', '3DS 2.x', 'BanglaQR'].map((tag) => (
              <div
                key={tag}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#E2E8F0',
                  fontSize: '16px',
                  fontWeight: 600,
                }}
              >
                {tag}
              </div>
            ))}
          </div>
          <span style={{ fontSize: '18px', color: '#34D399', fontWeight: 700 }}>
            100% Client-Side · Free Forever
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
