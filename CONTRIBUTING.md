# Contributing to Payment Workbench

Thank you for contributing to **Payment Workbench** ([paybench.dev](https://paybench.dev))! Contributions — bug fixes, new payment protocol tools, test vectors, and documentation improvements — are always welcome.

## Table of Contents

- [How to Contribute](#how-to-contribute)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Adding a New Tool](#adding-a-new-tool)
- [Design & Code Guidelines](#design--code-guidelines)
- [Verification Checklist](#verification-checklist)

## How to Contribute

1. **Bug Reports:** Open an issue with clear steps to reproduce, sample test vector (synthetic/non-production data only!), expected output, and actual output.
2. **Feature Requests:** Describe the payment specification (ISO 8583, EMVCo, ANSI X9, PCI, HSM) and a reference test vector when possible.
3. **Pull Requests:**
   ```bash
   git checkout -b feat/your-feature
   # make changes & verify build
   git commit -m "feat: add your feature"
   git push origin feat/your-feature
   ```

## Development Setup

### Prerequisites

- **Node.js 22+** (18+ supported)
- **pnpm** (recommended)

### Web App

```bash
git clone https://github.com/mahabub-bd/paymentstools.git
cd paymentstools
pnpm install
pnpm run dev
```

### Android App (`mobile/`)

See [mobile/README.md](mobile/README.md) for Expo & local Gradle APK build instructions.

### Available Scripts

```bash
pnpm run dev        # Start Vite dev server (http://localhost:3000)
pnpm run build      # Build production bundle into dist/
pnpm run preview    # Preview production bundle locally
npx tsc --noEmit    # Strict TypeScript check
```

## Project Structure

```text
paymentstools/
├── src/
│   ├── components/            # Web UI shell + 51 payment tool components
│   │   ├── Dashboard.tsx      # Workspace layout, routing & ToolTheoryCard host
│   │   ├── AppHeader.tsx      # Compact top bar (theme, pin, Jump, Support)
│   │   ├── AppSidebar.tsx     # Collapsible category sidebar
│   │   ├── SupportModal.tsx   # GitHub Sponsors + BanglaQR support modal
│   │   ├── ToolTheoryCard.tsx # Auto-rendered 3-column engineering reference
│   │   └── *.tsx              # ISO 8583, EMV, Crypto/HSM, PIN, Reference & Utility tools
│   ├── data/
│   │   ├── categories.ts      # Tool category metadata
│   │   ├── menuItems.ts       # All 51 tool definitions & shortcuts
│   │   └── toolTheory.ts      # Engineering theory reference entries per tool
│   ├── hooks/
│   │   └── useToolPreferences.ts # Favorites & recent tools persistence
│   └── utils/                 # Shared pure TS crypto, ISO 8583, EMV TLV & validation engines
├── mobile/                    # React Native (Expo) Android app sharing src/utils & src/data
├── public/                    # PWA manifest, service worker, SEO sitemap/robots, assets
├── Dockerfile                 # Multi-stage Node 22 + unprivileged Nginx build
├── nginx.conf                 # SPA fallback, gzip, cache & security headers
└── docker-compose.yml         # Local / VPS production compose stack
```

## Adding a New Tool

### 1. Create the Component

Place your component in `src/components/YourNewTool.tsx` following the compact, full-width workbench style:

```tsx
import { useState } from 'react';

const YourNewTool = ({ className = '' }: { className?: string }) => {
  const [input, setInput] = useState('');

  return (
    <div
      className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div>
          <h1 className="text-sm font-bold text-slate-900 dark:text-white">Your New Tool</h1>
          <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            Standard · Protocol Summary
          </p>
        </div>
      </div>

      <div className="p-4">
        {/* Compact form & output */}
      </div>
    </div>
  );
};

export default YourNewTool;
```

### 2. Register Metadata, Route & Theory

1. Add the menu entry in `src/data/menuItems.ts` (`id`, `label`, `icon`, `category`, `group`, `description`, `shortcut`).
2. Lazy-import and add `<Route path="/yournewtool" element={<YourNewTool />} />` in `src/components/Dashboard.tsx`.
3. Add a 3-column engineering reference entry for `yournewtool` in `src/data/toolTheory.ts`.
4. (Optional) Add the corresponding mobile screen in `mobile/src/screens/tools/` and register it in `mobile/src/screens/ToolScreenRegistry.tsx`.

## Design & Code Guidelines

- **Full-Width Compact Workbench:** Avoid outer `max-w-*` caps on tool pages; use `bg-white dark:bg-zinc-950`, `border-slate-200 dark:border-zinc-800`, `rounded-xl`, `h-9` monospace inputs, and crisp `blue-600` primary CTAs (avoid pastel rainbow gradients).
- **Shared Crypto & Parsers:** Put reusable cryptographic/protocol logic inside `src/utils/` with zero browser-only globals so both web and `mobile/` can share it.
- **Test Vectors Only:** Never commit live keys, real PANs, or proprietary bank data. Verify crypto logic against published NIST / ISO / EMVCo / Visa / Mastercard test vectors.
- **Conventional Commits:** `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`.

## Verification Checklist

Before opening a PR, confirm:

- [ ] `npx tsc --noEmit` exits with `0` errors
- [ ] `pnpm run build` succeeds cleanly
- [ ] Light mode and Dark mode both look crisp on desktop and mobile viewports
- [ ] If touching `mobile/` or shared `src/utils/`, `cd mobile && npx tsc --noEmit` exits with `0` errors

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
