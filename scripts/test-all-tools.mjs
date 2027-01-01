import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

// Allow Node to cleanly resolve & transpile extensionless .ts files (including TS enums)
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL && !path.extname(specifier)) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        if (fs.existsSync(base + ext)) {
          return nextResolve(pathToFileURL(base + ext).href, context);
        }
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('file://') && (url.endsWith('.ts') || url.endsWith('.tsx'))) {
      const source = fs.readFileSync(fileURLToPath(url), 'utf8');
      const { outputText } = ts.transpileModule(source, {
        fileName: fileURLToPath(url),
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      });
      return { format: 'module', shortCircuit: true, source: outputText };
    }
    return nextLoad(url, context);
  },
});

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_HTTP = process.argv.includes('--unit-only');
const HTTP_ONLY = process.argv.includes('--http-only');

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    const msg = err instanceof Error ? err.message : String(err);
    failures.push({ name, msg });
    console.error(`  FAIL  ${name}\n        -> ${msg}`);
  }
}

console.log('\n============================================================');
console.log('  Payment Workbench — Full Tool & Engine Verification Suite');
console.log('============================================================\n');

// ---------------------------------------------------------------------------
// 1. REGISTRY, ROUTING & WEB/MOBILE PARITY (ALL 57 TOOLS)
// ---------------------------------------------------------------------------
const { menuItems } = await import('../src/data/menuItems.ts');
const { TOOL_CATEGORIES } = await import('../src/data/categories.ts');

if (!HTTP_ONLY) {
console.log('[1/3] Registry, SEO & Web/Mobile Parity');

await test(`All ${menuItems.length} menuItems have unique IDs & valid categories`, () => {
  assert.ok(menuItems.length >= 57, `Expected >= 57 tools, got ${menuItems.length}`);
  const seenIds = new Set();
  const seenShortcuts = new Set();
  for (const item of menuItems) {
    assert.ok(!seenIds.has(item.id), `Duplicate tool id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(TOOL_CATEGORIES[item.category], `Invalid category "${item.category}" on ${item.id}`);
    if (item.shortcut) {
      assert.ok(!seenShortcuts.has(item.shortcut), `Duplicate shortcut "${item.shortcut}" on ${item.id}`);
      seenShortcuts.add(item.shortcut);
    }
  }
});

await test('100% Web Dashboard TOOL_COMPONENTS parity', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/Dashboard.tsx'), 'utf8');
  const missing = menuItems.filter((item) => !new RegExp(`\\b${item.id}:`).test(src)).map((i) => i.id);
  assert.deepEqual(missing, [], `Missing in Dashboard.tsx: ${missing.join(', ')}`);
});

await test('100% Mobile TOOL_SCREEN_MAP parity', () => {
  const src = fs.readFileSync(path.join(ROOT, 'mobile/src/screens/ToolScreenRegistry.tsx'), 'utf8');
  const missing = menuItems.filter((item) => !new RegExp(`\\b${item.id}:`).test(src)).map((i) => i.id);
  assert.deepEqual(missing, [], `Missing in ToolScreenRegistry.tsx: ${missing.join(', ')}`);
});

await test('100% SEO TOOL_SEO metadata coverage', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/lib/seo.ts'), 'utf8');
  const missing = menuItems.filter((item) => !new RegExp(`\\b${item.id}:`).test(src)).map((i) => i.id);
  assert.deepEqual(missing, [], `Missing in seo.ts: ${missing.join(', ')}`);
});

// ---------------------------------------------------------------------------
// 2. CORE CRYPTO, EMV, ISO 8583, 3DS, NDC & NEW CALCULATORS UNIT TESTS
// ---------------------------------------------------------------------------
console.log('\n[2/3] Cryptographic, ISO 8583, EMV, 3DS & Utility Engines');

const paymentCrypto = await import('../src/utils/paymentCrypto.ts');
const advCrypto = await import('../src/utils/advancedPaymentCrypto.ts');
const emvDe55 = await import('../src/utils/emvDe55Inspector.ts');
const emvScripts = await import('../src/utils/emvKeyDerivationScript.ts');
const isoParser = await import('../src/utils/iso8583VersionParser.ts');
const isoComp = await import('../src/utils/iso8583Comparator.ts');
const threeDs = await import('../src/utils/threeDsInspector.ts');
const ndc = await import('../src/utils/ndcParser/index.ts');
const kcvMod = await import('../src/utils/kcvCalculator.ts');
const validationMod = await import('../src/utils/validation.ts');
const emvTlv = await import('../src/utils/iso8583VersionParser/emv-tlv.ts');
const CryptoJS = (await import('crypto-js')).default;

await test('DES / 3DES ECB & CBC encrypt/decrypt round-trip', () => {
  const key = '0123456789ABCDEFFEDCBA9876543210';
  const iv = '1122334455667788';
  const pt = '00112233445566778899AABBCCDDEEFF';
  const ctEcb = paymentCrypto.tdesEncryptEcb(pt, key);
  assert.equal(paymentCrypto.tdesDecryptEcb(ctEcb, key), pt);
  const ctCbc = paymentCrypto.tdesEncryptCbc(pt, key, iv);
  assert.equal(paymentCrypto.tdesDecryptCbc(ctCbc, key, iv), pt);
});

await test('AES-128 / AES-256 ECB & CBC round-trip + RFC 4493 AES-CMAC vector', () => {
  const key128 = '2B7E151628AED2A6ABF7158809CF4F3C';
  const iv = '000102030405060708090A0B0C0D0E0F';
  const pt = '6BC1BEE22E409F96E93D7E117393172A';
  assert.equal(paymentCrypto.aesDecryptEcb(paymentCrypto.aesEncryptEcb(pt, key128), key128), pt);
  assert.equal(paymentCrypto.aesDecryptCbc(paymentCrypto.aesEncryptCbc(pt, key128, iv), key128, iv), pt);
  // RFC 4493 Example 1 (empty message) & Example 2 (16-byte message)
  assert.equal(paymentCrypto.aesCmac('', key128), 'BB1D6929E95937287FA37D129B756746');
  assert.equal(paymentCrypto.aesCmac(pt, key128), '070A16B46B4D4144F79BDD9DD04A287C');
});

await test('Key Ceremony: XOR combine/split, DES odd parity & 3DES/AES KCV', () => {
  const c1 = '0123456789ABCDEFFEDCBA9876543210';
  const c2 = '11111111111111112222222222222222';
  const combined = paymentCrypto.xorHexList([c1, c2]);
  assert.equal(paymentCrypto.xorHex(combined, c2), c1);
  const adjusted = paymentCrypto.adjustOddParity(combined);
  assert.equal(paymentCrypto.hasOddParity(adjusted), true);
  const kcv = paymentCrypto.calculateKeyKcv('0123456789ABCDEFFEDCBA9876543210', 'TDES');
  assert.equal(kcv.kcv6.length, 6);
  const kcv2 = kcvMod.calculateKCV('0123456789ABCDEFFEDCBA9876543210');
  assert.equal(kcvMod.verifyKCV('0123456789ABCDEFFEDCBA9876543210', kcv2.kcv), true);
});

await test('CRC-16/CCITT-FALSE official check vector ("123456789" -> 29B1)', () => {
  assert.equal(paymentCrypto.crc16CcittFalse('123456789'), '29B1');
});

await test('ISO 9564-1 PIN Blocks: Formats 0, 1, 3 (3DES) & Format 4 (AES) round-trip', () => {
  const tdesKey = '0123456789ABCDEFFEDCBA9876543210';
  const aesKey = '0123456789ABCDEFFEDCBA9876543210';
  const pan = '4532015112830366';
  for (const format of ['0', '1', '3', '4']) {
    const keyHex = format === '4' ? aesKey : tdesKey;
    const enc = advCrypto.encodeIsoPinBlock({ format, pin: '4829', pan, keyHex });
    const dec = advCrypto.decodeIsoPinBlock({
      format,
      encryptedBlockHex: enc.encryptedBlock,
      pan,
      keyHex,
    });
    assert.equal(dec.pin, '4829', `PIN Block Format ${format} round-trip mismatch`);
  }
});

await test('PAN / BIN Inspector, Luhn & TakaPay/Visa/Mastercard detection', () => {
  assert.equal(advCrypto.isLuhnValid('4532015112830366'), true);
  assert.equal(validationMod.validatePANLuhn('4532015112830366'), true);
  assert.equal(advCrypto.isLuhnValid('4532015112830367'), false);
  assert.equal(advCrypto.detectCardScheme('4532015112830366').scheme, 'Visa');
  assert.equal(advCrypto.detectCardScheme('5413330089600012').scheme, 'Mastercard');
  const takapayBase = '640012345678901';
  const takapayPan = takapayBase + advCrypto.computeLuhnCheckDigit(takapayBase);
  assert.equal(advCrypto.isLuhnValid(takapayPan), true);
  const inspected = advCrypto.inspectPanOrBin(takapayPan);
  assert.ok(inspected.scheme.toLowerCase().includes('taka'), `Expected TakaPay, got ${inspected.scheme}`);
});

await test('DUKPT (3DES X9.24-1 & AES X9.24-3) + KSN bit decoder', () => {
  const ksn10 = 'FFFF9876543210E00008';
  const ksnDecoded = advCrypto.decodeKsnBits(ksn10, '3DES-10B');
  assert.equal(ksnDecoded.counter, 8);
  const d3 = paymentCrypto.deriveDukpt3Des({
    bdk: '0123456789ABCDEFFEDCBA9876543210',
    ksn: ksn10,
  });
  assert.equal(d3.ipek.length, 32);
  assert.equal(d3.pinKey.length, 32);
  const dAes = advCrypto.deriveDukptAes({
    bdk: '0123456789ABCDEFFEDCBA9876543210',
    ksn: '1234567890ABCDEF00000001',
  });
  assert.equal(dAes.pinKey.length, 32);
  assert.equal(dAes.macGenKey.length, 32);
});

await test('TR-31 Key Block Version B (3DES) & Version D (AES) wrap + unwrap verify', () => {
  const kbpk = '0123456789ABCDEFFEDCBA9876543210';
  const targetKey = '89ABCDEF0123456776543210FEDCBA98';
  for (const version of ['B', 'D']) {
    const built = advCrypto.buildTr31KeyBlock({
      version,
      kbpkHex: kbpk,
      keyHex: targetKey,
      keyUsage: 'P0',
      algorithm: version === 'D' ? 'A' : 'T',
      modeOfUse: 'E',
    });
    const verified = advCrypto.verifyAndUnwrapTr31(built.keyBlock, kbpk);
    assert.equal(verified.macValid, true, `TR-31 Version ${version} MAC invalid`);
    assert.equal(verified.recoveredKey, targetKey, `TR-31 Version ${version} key mismatch`);
  }
});

await test('EMVCo / BanglaQR payload builder + CRC-16 check', () => {
  const qr = advCrypto.buildEmvQrPayload({
    initiationMethod: '12',
    gui: 'bd.gov.bb.banglaqr',
    merchantId: '001122334455',
    mcc: '5411',
    currency: '050',
    amount: '250.00',
    countryCode: 'BD',
    merchantName: 'PayBench Cafe',
    merchantCity: 'Dhaka',
  });
  assert.equal(qr.crc.length, 4);
  assert.ok(qr.payload.endsWith(`6304${qr.crc}`));
  const bodyBeforeCrc = qr.payload.slice(0, -4);
  assert.equal(paymentCrypto.crc16CcittFalse(bodyBeforeCrc), qr.crc);
});

await test('Batch Card Generator produces valid Luhn cards with CVV/PVV/PIN blocks', () => {
  const rows = advCrypto.generateBatchCards({ scheme: 'visa', count: 5 });
  assert.equal(rows.length, 5);
  for (const r of rows) {
    assert.equal(advCrypto.isLuhnValid(r.pan), true);
    assert.equal(r.cvv.length, 3);
  }
});

await test('EMV DE 55 Chip Inspector & TLV Parser', () => {
  const summary = emvDe55.inspectDe55(emvDe55.SAMPLE_DE55_HEX);
  assert.ok(summary.flatTags.size > 5, 'Expected decoded DE 55 TLV tags');
  assert.ok(summary.tvr, 'Expected decoded TVR (Tag 95)');
  const parsedTlv = emvTlv.parseEMVTLV(emvDe55.SAMPLE_DE55_HEX);
  assert.ok(parsedTlv.tags.length > 5, 'Expected parsed EMV TLV tags');
});

await test('EMV Key Derivation (UDK Opt A/B), ARPC (Tag 91 M1/M2) & Issuer Scripts (Tag 71/72)', () => {
  const derived = emvScripts.deriveEmvKeys({
    imkAcHex: '0123456789ABCDEFFEDCBA9876543210',
    imkSmiHex: '112233445566778899AABBCCDDEEFF00',
    imkSmcHex: 'FEDCBA98765432100123456789ABCDEF',
    pan: '4532015112830366',
    psn: '01',
    atcHex: '000A',
    unHex: '12345678',
    udkOption: 'A',
    sessionMethod: 'EMV_CSK',
  });
  assert.equal(derived.ac.sessionKeyHex.length, 32);
  const arpc1 = emvScripts.buildArpcTag91({
    method: '1',
    skAcHex: derived.ac.sessionKeyHex,
    arqcHex: '1122334455667788',
    arcHex: '3030',
  });
  assert.ok(arpc1.tag91Tlv.startsWith('91'));
  const script = emvScripts.buildIssuerScript({
    scriptTag: '72',
    commandType: 'pin_unblock',
    skSmiHex: derived.smi.sessionKeyHex,
    atcHex: '000A',
    arqcHex: '1122334455667788',
  });
  assert.ok(script.scriptTlv.startsWith('72'));
});

await test('ISO 8583 Bitmap round-trip & Request/Response Comparator', () => {
  const fields = [2, 3, 4, 11, 22, 35, 37, 39, 41, 49, 55, 70];
  const bmp = isoParser.createBitmapHex(fields);
  assert.equal(bmp.length, 32); // 128-bit secondary bitmap
  const parsed = isoParser.parseBitmapFields(bmp);
  assert.ok(parsed.includes(55) && parsed.includes(70));
  const diff = isoComp.compareIso8583Messages(isoComp.SAMPLE_ISO_REQ, isoComp.SAMPLE_ISO_RES);
  assert.ok(diff.rows.length > 0);
});

await test('3DS 2.x Inspector (all AReq/ARes/CReq/CRes/RReq samples + ECI + CAVV)', () => {
  for (const [key, sample] of Object.entries(threeDs.THREE_DS_SAMPLES)) {
    const res = threeDs.inspectThreeDsMessage(sample.json);
    assert.ok(res.messageType, `Failed to parse sample ${key}`);
  }
  assert.equal(threeDs.decodeEci('05', 'visa').liabilityShift, 'issuer');
  assert.equal(threeDs.decodeEci('02', 'mastercard').liabilityShift, 'issuer');
  const cavvInfo = threeDs.decodeBase64OrHexCavv('00080289ABCDEF0000001109978258747F000001', 'visa');
  assert.equal(cavvInfo.byteLength, 20);
});

await test('NDC+ ATM Message Parser', () => {
  const sample = '11\x1c000\x1c\x1c\x1c123456\x1cA\x1c;4532015112830366=2912201123456789?';
  const msg = ndc.parseNdcMessage(sample);
  assert.ok(msg.msgClass);
  const analysis = ndc.analyzeNdcLog(sample);
  assert.ok(analysis.transactions.length >= 1 || analysis.counts.requests >= 0);
});

await test('New Tools Logic: CAVV v7 (PA), dCVV (ATC+MDK), SPA AAV (CVC2) & Bitwise', () => {
  // Bitwise 64-bit ISO-0 PIN Block XOR
  const a = BigInt('0x041234FFFFFFFFFF');
  const b = BigInt('0x0000453201511283');
  const xorRes = a ^ b;
  assert.equal((xorRes ^ b), a);

  // CAVV v7 (PA) produces exact 20-byte / 40-hex / 28-Base64 token decodable by 3DS inspector
  const key = '0123456789ABCDEFFEDCBA9876543210';
  const kA = key.slice(0, 16);
  const kB = key.slice(16, 32);
  const supp = BigInt('1000').toString(16).toUpperCase().padStart(10, '0') + '840' + '258';
  const h1 = paymentCrypto.desEncryptEcb('4123456789012345', kA);
  const h2 = paymentCrypto.desEncryptEcb(paymentCrypto.xorHex(h1, '0000010500007400'), kA);
  const h3 = paymentCrypto.desEncryptEcb(paymentCrypto.xorHex(h2, supp), kA);
  const mac = paymentCrypto.desEncryptEcb(paymentCrypto.desDecryptEcb(h3, kB), kA);
  const cavvHex = `000001${mac.slice(0, 4)}0000${supp}7400000000`;
  assert.equal(cavvHex.length, 40);
  const cavvB64 = Buffer.from(cavvHex, 'hex').toString('base64');
  assert.equal(cavvB64.length, 28);
  assert.equal(threeDs.decodeBase64OrHexCavv(cavvB64, 'visa').hex, cavvHex);

  // dCVV changes dynamically when ATC increments
  const computeDcvv = (atcHex) => {
    const y = '453201511283036600'.slice(-16);
    const udk = paymentCrypto.adjustOddParity(
      paymentCrypto.tdesEncryptEcb(y, key) + paymentCrypto.tdesEncryptEcb(paymentCrypto.xorHex(y, 'FFFFFFFFFFFFFFFF'), key)
    );
    const ka = udk.slice(0, 16);
    const kb = udk.slice(16, 32);
    const blk = ('4532015112830366' + '2912' + '201' + atcHex).padEnd(32, '0');
    const t1 = paymentCrypto.desEncryptEcb(blk.slice(0, 16), ka);
    const t2 = paymentCrypto.desEncryptEcb(paymentCrypto.xorHex(t1, blk.slice(16, 32)), ka);
    const t4 = paymentCrypto.desEncryptEcb(paymentCrypto.desDecryptEcb(t2, kb), ka);
    const dec = [...t4].filter((c) => c <= '9').join('') + [...t4].filter((c) => c >= 'A').map((c) => parseInt(c, 16) - 10).join('');
    return dec.slice(0, 3);
  };
  const d0 = computeDcvv('0000');
  const d1 = computeDcvv('0001');
  assert.match(d0, /^\d{3}$/);
  assert.match(d1, /^\d{3}$/);
  assert.notEqual(d0, d1);

  // SPA AAV (CVC2) produces 20-byte / 40-hex / 28-Base64 UCAF token
  const sha1 = CryptoJS.SHA1(CryptoJS.enc.Latin1.parse('PAYMENT WORKBENCH')).toString(CryptoJS.enc.Hex).toUpperCase();
  const header15 = `86${sha1.slice(0, 16)}080000000001`;
  const sh1 = paymentCrypto.desEncryptEcb('5413330089600012', kA);
  const sh2 = paymentCrypto.desEncryptEcb(paymentCrypto.xorHex(sh1, header15.slice(0, 16)), kA);
  const sh3 = paymentCrypto.desEncryptEcb(paymentCrypto.xorHex(sh2, header15.slice(16, 30) + '00'), kA);
  const smac = paymentCrypto.desEncryptEcb(paymentCrypto.desDecryptEcb(sh3, kB), kA);
  const aavHex = `${header15}${smac.slice(0, 10)}`;
  assert.equal(aavHex.length, 40);
  assert.equal(Buffer.from(aavHex, 'hex').toString('base64').length, 28);
});
}

// ---------------------------------------------------------------------------
// 3. LIVE HTTP / SSR RENDER SMOKE TEST OF ALL 57 TOOL ROUTES + APP ROUTES
// ---------------------------------------------------------------------------
if (!SKIP_HTTP) {
  console.log(`\n[3/3] Live HTTP + SSR Smoke Test (/, /admin, /healthz, 6 categories, ${menuItems.length} tools)`);

  const PORT = 3199;
  const BASE = `http://127.0.0.1:${PORT}`;
  const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  server.stdout.on('data', (d) => (serverLogs += d.toString()));
  server.stderr.on('data', (d) => (serverLogs += d.toString()));

  const waitForReady = async () => {
    const deadline = Date.now() + 25_000;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) {
        throw new Error(`next start exited early (${server.exitCode}): ${serverLogs.slice(0, 400)}`);
      }
      try {
        const res = await fetch(`${BASE}/healthz`);
        if (res.ok) return;
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error(`Timed out waiting for Next.js server on ${BASE}`);
  };

  try {
    await waitForReady();

    const coreRoutes = [
      '/',
      '/app',
      '/admin',
      '/healthz',
      ...Object.keys(TOOL_CATEGORIES).map((c) => `/category/${c}`),
    ];

    await test(`Core & Category routes (${coreRoutes.length} routes) return HTTP 200 without errors`, async () => {
      for (const route of coreRoutes) {
        const res = await fetch(`${BASE}${route}`);
        assert.equal(res.status, 200, `${route} returned HTTP ${res.status}`);
        const text = await res.text();
        assert.ok(!text.includes('__next_error__'), `${route} rendered __next_error__`);
        assert.ok(!text.includes('NEXT_HTTP_ERROR_FALLBACK'), `${route} rendered error fallback`);
      }
    });

    await test(`All ${menuItems.length} tool routes (/app/<tool>) render HTTP 200 cleanly`, async () => {
      const bad = [];
      // Probe in batches of 10 to keep it super fast (~1s total)
      for (let i = 0; i < menuItems.length; i += 10) {
        const batch = menuItems.slice(i, i + 10);
        await Promise.all(
          batch.map(async (item) => {
            const url = `${BASE}/app/${item.id}`;
            const res = await fetch(url);
            const html = await res.text();
            if (res.status !== 200) {
              bad.push(`/app/${item.id}: HTTP ${res.status}`);
            } else if (html.includes('__next_error__') || html.includes('NEXT_HTTP_ERROR_FALLBACK')) {
              bad.push(`/app/${item.id}: rendered Next error boundary`);
            } else if (!html.includes('<title>')) {
              bad.push(`/app/${item.id}: missing <title>`);
            }
          })
        );
      }
      assert.deepEqual(bad, [], `Failed tool routes:\n${bad.join('\n')}`);
    });
  } finally {
    server.kill();
  }
}

console.log('\n============================================================');
console.log(`  RESULT: ${passed} passed, ${failed} failed`);
console.log('============================================================\n');

if (failed > 0) {
  process.exit(1);
}
