import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import '../App.css';
import { BASE_KEYWORDS, SITE_AUTHOR, SITE_NAME, SITE_URL } from '../lib/seo';
import { Providers } from './providers';

const quicksand = localFont({
  src: [
    { path: './fonts/Quicksand_400Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Quicksand_500Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/Quicksand_600SemiBold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/Quicksand_700Bold.ttf', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-quicksand',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#090D16' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Open-Source ISO 8583, EMV, HSM & PIN Engineering Tools`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Payment Workbench (paybench.dev) — 57 free, open-source, 100% browser-based ISO 8583 parser & bitmap editor, DE 55 EMV TLV inspector, Visa PVV, CVV, dCVV, CAVV v7 (PA), Mastercard SPA AAV, PIN block (Fmt 0/1/3/4 AES), DUKPT, TR-31, 3DS 2.x, BanglaQR, Bitwise calculator, and HSM utilities.',
  keywords: BASE_KEYWORDS,
  authors: [{ name: SITE_AUTHOR, url: 'https://github.com/mahabub-bd' }],
  creator: SITE_AUTHOR,
  publisher: SITE_NAME,
  category: 'technology',
  applicationName: SITE_NAME,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ISO 8583, EMV, HSM & PIN Engineering Tools`,
    description:
      '57 open-source payment systems utilities running locally in your browser at paybench.dev: ISO 8583, EMV TLV/DE 55, Visa PVV, dCVV, CAVV v7, Mastercard SPA AAV, DUKPT, TR-31, 3DS 2.x, Key Ceremony, Bitwise Calculator, and BanglaQR.',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Payment Systems Engineering Tools`,
    description:
      'Free open-source ISO 8583, EMV, HSM, DUKPT, TR-31, 3DS 2.x & PIN tools running locally in your browser at paybench.dev.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={quicksand.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={quicksand.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
