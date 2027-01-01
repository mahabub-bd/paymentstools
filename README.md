# Payment Workbench

<div align="center">

  [![Live App](https://img.shields.io/badge/Live-paybench.dev-2563EB?style=flat-square)](https://paybench.dev)
  ![ISO 8583](https://img.shields.io/badge/ISO%208583-1987%20%7C%201993%20%7C%202003-0284C7?style=flat-square)
  ![EMV](https://img.shields.io/badge/EMV-Book%201--4%20%26%20QR-059669?style=flat-square)
  ![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square)
  ![Android](https://img.shields.io/badge/Android-React%20Native%20APK-3DDC84?style=flat-square)
  ![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square)
  [![License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)
  [![GitHub Sponsors](https://img.shields.io/badge/Sponsor-GitHub%20Sponsors-EA4AAA?style=flat-square)](https://github.com/sponsors/mahabub-bd)

  **Open-source, 100% client-side payment systems engineering workbench for ISO 8583, EMV, HSM, PIN, DUKPT, TR-31, and BanglaQR.**

  [Live Site (paybench.dev)](https://paybench.dev) • [Tools (51)](#available-tools-51) • [Web Setup](#web-development) • [Docker & Dokploy](#docker--dokploy-deployment) • [Android App](#android-mobile-app) • [Support](#support-this-project)

</div>

---

## Overview

**Payment Workbench** ([paybench.dev](https://paybench.dev)) is an open-source, offline-capable web & Android engineering suite built for payment switch engineers, issuer/acquirer host developers, HSM operators, and L2/L3 certification testers.

- **51 specialized utilities** across ISO 8583, EMV, Crypto & HSM, PIN, Reference tables, and QA Generators
- **100% local execution** — all cryptographic, parsing, and card operations run strictly in your browser or on-device with zero network transmission
- **Built-in Engineering References** — every tool includes protocol theory, bit/byte layouts, and HSM command cross-references
- **Fast Power-User Workflow** — `Ctrl+K` Command Palette, pinned favorites, recent history, light/dark mode, and one-click tool handoffs
- **Web PWA + Native Android APK** — installable offline web app plus a standalone Material 3 React Native Android app in [`mobile/`](mobile/README.md)

---

## Available Tools (51)

### ISO 8583 Tools (11)

| Tool | Shortcut | Description |
|------|----------|-------------|
| **Bitmap Editor** | `1` | Interactive 64/128-bit Primary & Secondary bitmap editor with MTI builder, 8-byte filter ribbon & message presets |
| **Message Parser** | `2` | Parse ISO 8583:1987/1993/2003 ASCII & BCD messages with DE 55 inspection and Excel export |
| **ISO 8583 Builder** | — | Assemble and pack ISO 8583 BCD/ASCII messages with auto-generated bitmaps |
| **ISO 8583 Diff** | — | Field-by-field Request vs Response / switch message comparator |
| **MTI Reference** | `3` | Complete Message Type Indicator breakdown & reference |
| **DE 39 & DE 3 Ref** | — | ISO Response Codes (DE 39) & Processing Code (DE 3) decoder |
| **POS Entry Mode** | `5` | Decode DE 22 — PAN Entry Mode & PIN Capability |
| **POS Condition** | `P` | Decode DE 25 — Point of Service Condition Code |
| **NDC Parser** | `H` | Parse ATM NDC+ messages and transaction logs |
| **MAC Calculator** | `M` | ANSI X9.9, X9.19 Retail MAC (ISO 9797-1 Alg 3) & padding calculators |
| **Thales HSM** | `4` | Thales payShield HSM host command & error code reference |

### EMV & Chip Tools (18)

| Tool | Shortcut | Description |
|------|----------|-------------|
| **DE 55 Chip Inspector** | — | One-click Field 55 TLV parser with inline TVR, TSI, AIP, CVM, IAD & CID decoding |
| **TLV Parser** | `6` | Recursive BER-TLV parser with tag & length decoding |
| **APDU Parser** | `N` | Parse EMV APDU logs (SELECT, GPO, READ RECORD, GENERATE AC) & transaction flow |
| **TLV Builder** | `B` | Construct valid BER-TLV payloads interactively |
| **TLV Comparator** | `O` | Compare two EMV TLV payloads tag-by-tag |
| **EMV & NFC Tags** | `7` | Searchable EMV & NFC tag dictionary |
| **RID Reference** | `R` | Registered Application Provider Identifiers (RIDs) |
| **Cryptogram Calc** | `A` | ARQC / TC / AAC & ARPC cryptogram calculator |
| **CAVV Decoder** | `Z` | 3D Secure CAVV / AAV / AEVV decoder |
| **TVR** | `V` | Tag `95` — Terminal Verification Results (5 bytes / 40 bits) |
| **CVM Results** | `Y` | Tag `9F34` — Cardholder Verification Method Results |
| **AIP** | `U` | Tag `82` — Application Interchange Profile |
| **IAD** | `D` | Tag `9F10` — Issuer Application Data (Visa / Mastercard) |
| **CVR** | `X` | Card Verification Results bitfield decoder |
| **Terminal Capabilities** | `Q` | Tag `9F33` — Terminal Capabilities (3 bytes) |
| **TSI Decoder** | `S` | Tag `9B` — Transaction Status Information |
| **CVM List / AUC / 9F40** | — | Decode Tags `8E` (CVM List), `9F07` (Application Usage Control) & `9F40` |
| **EMVCo / BanglaQR** | — | Decode, verify CRC-16, generate & scan EMVCo / BanglaQR merchant payloads |

### Crypto & HSM Tools (4)

| Tool | Description |
|------|-------------|
| **Key Ceremony & KCV** | XOR 2/3 clear key components, enforce DES odd parity, compute 3DES & AES-CMAC KCV |
| **DES / 3DES / AES Calc** | ECB/CBC encryption & decryption, ISO 7816-4 / PKCS#7 / Zero padding & AES-CMAC |
| **DUKPT (3DES & AES)** | ANSI X9.24-1 3DES & X9.24-3 AES DUKPT IPEK/session key derivation + visual KSN decoder |
| **TR-31 Wrap & Verify** | Build, wrap, decode & verify MAC on ANSI X9.143 (TR-31) Version B & D key blocks |

### PIN & Card Security Tools (5)

| Tool | Shortcut | Description |
|------|----------|-------------|
| **PIN Block (Fmt 0/1/3/4)** | `8` | ISO 9564-1 Formats 0, 1, 3 (3DES) & Format 4 (AES-128/192/256) encode & decode |
| **PIN from Block** | `9` | Decrypt 3DES PIN blocks & extract ISO Format 0 PINs |
| **Visa PVV** | `0` | Generate & verify Visa PVV (3DES ECB + two-pass decimalization + nibble trace + KCV) |
| **IBM 3624 PIN Offset** | — | Derive Natural PIN, calculate/verify Mod-10 PIN Offset with custom decimalization tables |
| **CVV Calculator** | `C` | Calculate CVV, CVV2, CVC & iCVV/iCAVV with live CVK KCV |

### Reference Data (7)

| Tool | Shortcut | Description |
|------|----------|-------------|
| **Service Codes** | `W` | 3-digit ISO 7813 Service Restriction Code lookup & builder |
| **MCC List** | `E` | Searchable Merchant Category Code directory |
| **AID List** | `I` | EMV Application Identifier (AID) catalog |
| **Currency & Country** | — | ISO 4217 currency & ISO 3166-1 numeric/alpha country codes |
| **Payment Keys** | `K` | Payment key hierarchy reference (LMK, ZMK, TMK, ZPK, TPK, TAK, PVK, CVK, BDK, IMK) |
| **EMV Test Keys** | `J` | Visa ADVT & Mastercard MTIP test key sets |
| **Knowledge Base** | `L` | Payment systems engineering articles & protocol guides |

### Utilities & QA Generators (6)

| Tool | Shortcut | Description |
|------|----------|-------------|
| **PAN / BIN & Luhn** | — | Luhn Mod-10 validator, BIN/TakaPay brand detector, PCI masking & SHA-256 token |
| **Batch Data Generator** | — | Generate 10–500 synthetic test cards with PVV, CVV & PIN blocks and export to Excel |
| **Saved Test Profiles** | — | Save reusable JSON test kits locally with 1-click Send-To-Tool handoff |
| **Card Generator** | `G` | Physical ID-1 (`85.6 × 53.98 mm`) test card visualizer (Visa, MC, Amex, Discover, JCB, UnionPay, TakaPay) |
| **Track Generator** | `F` | Generate ISO 7813 Track 1 & Track 2 magnetic stripe strings |
| **Converters** | `T` | Hex, ASCII, Binary, EBCDIC, BCD, Base64 & XOR conversions |

---

## Web Development

### Prerequisites

- **Node.js 22+** (18+ supported)
- **pnpm** (recommended) or `npm`

### Local Setup

```bash
git clone https://github.com/mahabub-bd/paymentstools.git
cd paymentstools
pnpm install
pnpm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

```bash
pnpm run dev        # Start Vite dev server
pnpm run build      # Build production bundle into dist/
pnpm run preview    # Preview production bundle locally
npx tsc --noEmit    # Run strict TypeScript typecheck
```

---

## Docker & Dokploy Deployment

Payment Workbench includes hardened multi-stage Dockerfiles for separate frontend and backend deployments:
- **[Dockerfile.frontend](Dockerfile.frontend)** — Vite React frontend (`node:24-alpine` builder + unprivileged static SPA runtime)
- **[Dockerfile.backend](Dockerfile.backend)** — NestJS + PostgreSQL API (`node:24-alpine` builder + unprivileged runtime)

### Run with Docker Compose

```bash
# Build and start on http://localhost:8080 (persists SQLite DB in paybench-data volume)
docker compose up -d --build

# Or specify a custom host port
PORT=3000 docker compose up -d --build

# Verify container health & visitor API
curl http://localhost:8080/healthz
curl http://localhost:8080/api/visits
```

### Dokploy / Coolify / PaaS Settings

| Setting | Frontend App | Backend App |
|---------|--------------|-------------|
| **Build Type** | Dockerfile | Dockerfile |
| **Docker File** | `Dockerfile.frontend` | `Dockerfile.backend` |
| **Docker Context Path** | `.` | `.` |
| **Container Port** | `8080` | `8080` |
| **Health Check Path** | `/healthz` | `/api/health` |
| **Key Env / Build Args** | `VITE_API_BASE_URL=https://api.paybench.dev` | PostgreSQL (`DB_*`), `CORS_ORIGIN`, `ADMIN_*`, `JWT_SECRET`, `ZEPTOMAIL_*` |

---

## Android Mobile App

The standalone React Native (Expo + TypeScript) Android app lives in [`mobile/`](mobile/) and shares the core TypeScript crypto/parsing engines from `src/`.

- Material 3 4-tab navigation (**Home**, **Tools**, **Pinned**, **Search**) + animated slide-in drawer
- Works 100% offline with embedded Hermes bytecode bundle
- Native BanglaQR / EMVCo live camera QR scanner (`expo-camera`)
- Compact single-ABI `arm64-v8a` release APK (~13 MB)

See [`mobile/README.md`](mobile/README.md) for local setup and Gradle APK build instructions.

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` / `Cmd+K` | Open Quick Jump Command Palette |
| `/` | Focus inline search on Home page |
| `[` | Toggle sidebar |
| `?` | Show all keyboard shortcuts |
| `0`–`9`, `A`–`Z` | Jump directly to mapped tools |
| `Esc` | Close active modal |

---

## Tech Stack

- **Web:** React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7, CryptoJS, SheetJS (`xlsx`)
- **Mobile:** Expo SDK 58, React Native 0.88, TypeScript, Hermes, `expo-camera`, `expo-clipboard`, AsyncStorage
- **Deployment:** Multi-stage Docker (`node:24-alpine` SPA + embedded `node:sqlite` server), persistent `/data` volume, PWA Service Worker

---

## Security Notice

> **For development, education, and UAT/certification testing only.**
>
> - Never enter live production PANs, PINs, or HSM keys into any web or mobile utility.
> - Always follow PCI-DSS & PCI PIN security standards.
> - All computations run 100% client-side in memory; zero card or key data is sent to any server.

---

## Support This Project

Payment Workbench is **free and open-source** with zero ads or tracking. If it saves you time in switch/EMV/HSM engineering, consider supporting `paybench.dev` hosting and maintenance:

- **Global:** [Sponsor on GitHub Sponsors](https://github.com/sponsors/mahabub-bd)
- **Bangladesh:** Scan the **BanglaQR** inside the app's **Support** dialog
- **Free:** Star this repository on GitHub

---

## Author & License

**Mahabub Hossain**

- 🌐 Website: [paybench.dev](https://paybench.dev)
- 📧 Email: [contact@mahabub.bd](mailto:contact@mahabub.bd)
- 💼 LinkedIn: [mahabubhossainbd](https://www.linkedin.com/in/mahabubhossainbd/)
- 🐙 GitHub: [@mahabub-bd](https://github.com/mahabub-bd)

Licensed under the [MIT License](LICENSE).
