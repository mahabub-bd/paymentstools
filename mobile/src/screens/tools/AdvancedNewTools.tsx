import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import {
  buildEmvQrPayload,
  buildTr31KeyBlock,
  decodeIsoPinBlock,
  decodeKsnBits,
  deriveDukptAes,
  encodeIsoPinBlock,
  generateBatchCards,
  inspectPanOrBin,
  verifyAndUnwrapTr31,
  type IsoPinBlockFormat,
} from '../../../../src/utils/advancedPaymentCrypto';
import { inspectDe55, SAMPLE_DE55_HEX } from '../../../../src/utils/emvDe55Inspector';
import {
  compareIso8583Messages,
  SAMPLE_ISO_REQ,
  SAMPLE_ISO_RES,
} from '../../../../src/utils/iso8583Comparator';
import { crc16CcittFalse, deriveDukpt3Des } from '../../../../src/utils/paymentCrypto';
import { generateQrMatrix } from '../../../../src/utils/qrMatrix';
import {
  DEFAULT_PROFILES,
  parseImportedProfiles,
  PROFILES_STORAGE_KEY,
  serializeProfiles,
  type SavedTestProfile,
} from '../../../../src/utils/toolChaining';
import {
  ActionButton,
  CopyResultBox,
  ErrorBanner,
  KeyValueRow,
  MONO_FONT,
  MonoInput,
  PillTabs,
  ScreenCard,
  ScreenScroll,
  SectionTitle,
  SwitchRow,
} from '../../components/UiPrimitives';
import { FONT } from '../../fonts';
import { useToolHandoff } from '../../handoff';
import { triggerHaptic, useAppTheme } from '../../theme';

/* ============================================================================
 * 1. ALL-IN-ONE DE 55 / EMV CHIP INSPECTOR
 * ============================================================================ */
export const De55InspectorScreen = () => {
  const { colors } = useAppTheme();
  const { consumeHandoff } = useToolHandoff();
  const [hex, setHex] = useState(SAMPLE_DE55_HEX);

  useEffect(() => {
    const h = consumeHandoff();
    if (h?.tlvHex) setHex(h.tlvHex);
  }, [consumeHandoff]);

  const { summary, error } = useMemo(() => {
    if (!hex.trim()) return { summary: null, error: '' };
    try {
      return { summary: inspectDe55(hex), error: '' };
    } catch (e) {
      return { summary: null, error: (e as Error).message };
    }
  }, [hex]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle
          title="All-in-One DE 55 Inspector"
          subtitle="Parses Field 55 TLV + inline decodes TVR, TSI, AIP, CVM, IAD, CID & Amount"
        />
        <MonoInput label="Raw DE 55 Hex" value={hex} onChangeText={setHex} multiline placeholder="9F2608..." />
        <ActionButton label="Load Sample DE 55" variant="secondary" onPress={() => setHex(SAMPLE_DE55_HEX)} />
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {summary && (
        <>
          <ScreenCard>
            <SectionTitle title="Transaction Summary" subtitle={`${summary.flatTags.size} EMV tags decoded`} />
            {summary.cryptogram && (
              <>
                <KeyValueRow k="Cryptogram (9F27)" v={`${summary.cryptogram.type} (0x${summary.cryptogram.cidHex})`} highlight />
                {summary.cryptogram.arqcHex && <KeyValueRow k="ARQC / TC (9F26)" v={summary.cryptogram.arqcHex} />}
                {summary.cryptogram.atcHex && <KeyValueRow k="ATC (9F36)" v={`${summary.cryptogram.atcHex} (${parseInt(summary.cryptogram.atcHex, 16)})`} />}
              </>
            )}
            {summary.amount && (
              <>
                {summary.amount.formattedAmount && (
                  <KeyValueRow
                    k="Amount (9F02)"
                    v={`${summary.amount.formattedAmount} ${summary.amount.currencyAlpha || summary.amount.currencyCode || ''}`}
                    highlight
                  />
                )}
                {summary.amount.txDate && <KeyValueRow k="Date / Type" v={`${summary.amount.txDate} · ${summary.amount.txTypeLabel || ''}`} mono={false} />}
              </>
            )}
            {summary.cvmResults && (
              <>
                <KeyValueRow k="CVM Result (9F34)" v={`${summary.cvmResults.result} (${summary.cvmResults.hex})`} highlight />
                <KeyValueRow k="CVM Method" v={summary.cvmResults.method} mono={false} />
              </>
            )}
            {summary.aid && <KeyValueRow k="AID" v={summary.aid} />}
          </ScreenCard>

          {summary.tvr && (
            <ScreenCard>
              <SectionTitle title={`TVR — Tag 95 (${summary.tvr.hex})`} subtitle={`${summary.tvr.activeFlags.length} active bits`} />
              {summary.tvr.activeFlags.length === 0 ? (
                <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.success }}>All TVR bits are 0</Text>
              ) : (
                summary.tvr.activeFlags.map((f, i) => (
                  <Text key={i} style={{ fontFamily: FONT.medium, fontSize: 11.5, color: colors.text, marginBottom: 4 }}>
                    • [B{f.byte}b{f.bit}] {f.label}
                  </Text>
                ))
              )}
            </ScreenCard>
          )}

          {summary.tsi && (
            <ScreenCard>
              <SectionTitle title={`TSI — Tag 9B (${summary.tsi.hex})`} />
              {summary.tsi.activeFlags.map((f, i) => (
                <Text key={i} style={{ fontFamily: FONT.medium, fontSize: 11.5, color: colors.text, marginBottom: 3 }}>
                  • {f.label}
                </Text>
              ))}
            </ScreenCard>
          )}

          {summary.aip && (
            <ScreenCard>
              <SectionTitle title={`AIP — Tag 82 (${summary.aip.hex})`} />
              {summary.aip.activeFlags.map((f, i) => (
                <Text key={i} style={{ fontFamily: FONT.medium, fontSize: 11.5, color: colors.text, marginBottom: 3 }}>
                  • {f.label}
                </Text>
              ))}
            </ScreenCard>
          )}

          {summary.iad && (
            <ScreenCard>
              <SectionTitle title={`IAD / CVR — Tag 9F10`} subtitle={summary.iad.hex} />
              {summary.iad.notes.map((n, i) => (
                <Text key={i} style={{ fontFamily: FONT.medium, fontSize: 11.5, color: colors.text, marginBottom: 3 }}>
                  • {n}
                </Text>
              ))}
            </ScreenCard>
          )}
        </>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 2. ISO 8583 MESSAGE COMPARATOR (REQUEST VS RESPONSE DIFF)
 * ============================================================================ */
export const IsoComparatorScreen = () => {
  const { colors } = useAppTheme();
  const [msgA, setMsgA] = useState(SAMPLE_ISO_REQ);
  const [msgB, setMsgB] = useState(SAMPLE_ISO_RES);
  const [hasLen, setHasLen] = useState(false);
  const [hasTpdu, setHasTpdu] = useState(false);
  const [onlyDiff, setOnlyDiff] = useState(false);

  const { result, error } = useMemo(() => {
    if (!msgA.trim() || !msgB.trim()) return { result: null, error: '' };
    try {
      return { result: compareIso8583Messages(msgA, msgB, { hasLengthPrefix: hasLen, hasTPDU: hasTpdu }), error: '' };
    } catch (e) {
      return { result: null, error: (e as Error).message };
    }
  }, [msgA, msgB, hasLen, hasTpdu]);

  const rows = result ? (onlyDiff ? result.rows.filter((r) => r.status !== 'MATCH') : result.rows) : [];

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="ISO 8583 Message Diff" subtitle="Compare Request vs Response Data Elements" />
        <MonoInput label="Message A (Request)" value={msgA} onChangeText={setMsgA} multiline />
        <MonoInput label="Message B (Response)" value={msgB} onChangeText={setMsgB} multiline />
        <View style={{ gap: 6 }}>
          <SwitchRow label="2-Byte Length Prefix" value={hasLen} onToggle={() => setHasLen((v) => !v)} />
          <SwitchRow label="5-Byte TPDU Header" value={hasTpdu} onToggle={() => setHasTpdu((v) => !v)} />
          <SwitchRow label="Show Changes Only" value={onlyDiff} onToggle={() => setOnlyDiff((v) => !v)} />
        </View>
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {result && (
        <ScreenCard>
          <SectionTitle
            title={`MTI ${result.mtiA} → ${result.mtiB}`}
            subtitle={`Match: ${result.summary.matched} · Diff: ${result.summary.different} · Only A: ${result.summary.onlyA} · Only B: ${result.summary.onlyB}`}
          />
          {rows.map((r) => (
            <View
              key={r.field}
              style={{
                paddingVertical: 8,
                borderBottomWidth: 0.5,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text }}>
                  DE {r.field} · {r.name}
                </Text>
                <Text
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 10,
                    fontWeight: '700',
                    color: r.status === 'MATCH' ? colors.success : r.status === 'DIFF' ? colors.warning : colors.accent,
                  }}
                >
                  {r.status}
                </Text>
              </View>
              {r.valueA !== undefined && (
                <Text style={{ fontFamily: MONO_FONT, fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                  A: {r.valueA}
                </Text>
              )}
              {r.valueB !== undefined && (
                <Text style={{ fontFamily: MONO_FONT, fontSize: 11, color: colors.text, marginTop: 1 }}>
                  B: {r.valueB}
                </Text>
              )}
            </View>
          ))}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 3. ISO 9564-1 FORMAT 0, 1, 3 & FORMAT 4 (AES) PIN BLOCK
 * ============================================================================ */
export const EnhancedPinBlockScreen = () => {
  const { consumeHandoff } = useToolHandoff();
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [format, setFormat] = useState<IsoPinBlockFormat>('4');
  const [pan, setPan] = useState('4532015112830366');
  const [pin, setPin] = useState('1234');
  const [keyHex, setKeyHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [cipher, setCipher] = useState('');
  const [output, setOutput] = useState<string>('');
  const [meta, setMeta] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    const h = consumeHandoff();
    if (h) {
      if (h.pan) setPan(h.pan);
      if (h.pin) setPin(h.pin);
      if (h.keyHex) setKeyHex(h.keyHex);
    }
  }, [consumeHandoff]);

  const handleRun = () => {
    setError('');
    try {
      if (mode === 'encode') {
        const res = encodeIsoPinBlock({ format, pin, pan, keyHex });
        setOutput(res.encryptedBlock);
        setCipher(res.encryptedBlock);
        setMeta(`${res.algorithm} · Key KCV ${res.keyKcv} · PIN Field ${res.pinField}`);
      } else {
        const res = decodeIsoPinBlock({ format, encryptedBlockHex: cipher, pan, keyHex });
        setOutput(res.valid ? res.pin : 'INVALID PIN BLOCK');
        setMeta(`Clear Field: ${res.clearPinField}`);
      }
    } catch (e) {
      setError((e as Error).message);
      setOutput('');
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="ISO 9564-1 PIN Block (Fmt 0/1/3/4)" subtitle="3DES (Formats 0/1/3) & AES-128/192/256 (Format 4)" />
        <View style={{ gap: 8, marginBottom: 10 }}>
          <PillTabs
            items={[
              { id: 'encode', label: 'Encrypt' },
              { id: 'decode', label: 'Decrypt' },
            ]}
            active={mode}
            onChange={setMode}
          />
          <PillTabs
            items={[
              { id: '0', label: 'Fmt 0 (3DES)' },
              { id: '1', label: 'Fmt 1 (3DES)' },
              { id: '3', label: 'Fmt 3 (3DES)' },
              { id: '4', label: 'Fmt 4 (AES)' },
            ]}
            active={format}
            onChange={setFormat}
          />
        </View>

        {mode === 'encode' ? (
          <MonoInput label="PIN (4–12 digits)" value={pin} onChangeText={setPin} keyboardType="numeric" />
        ) : (
          <MonoInput label="Encrypted PIN Block Hex" value={cipher} onChangeText={setCipher} />
        )}
        {format !== '1' && <MonoInput label="PAN" value={pan} onChangeText={setPan} keyboardType="numeric" />}
        <MonoInput
          label={format === '4' ? 'AES PEK/ZPK (32/48/64 hex)' : '3DES PEK/ZPK (16/32/48 hex)'}
          value={keyHex}
          onChangeText={setKeyHex}
        />
        <ActionButton label={mode === 'encode' ? `Calculate Format ${format}` : `Decrypt Format ${format}`} onPress={handleRun} />
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}
      {output ? (
        <CopyResultBox
          label={mode === 'encode' ? `Encrypted Format ${format} PIN Block` : 'Extracted PIN'}
          value={output}
          subtext={meta}
          accent
        />
      ) : null}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 4. PAN / BIN INSPECTOR & LUHN TOOLKIT (+ SEND TO CHAINING)
 * ============================================================================ */
export const PanBinInspectorScreen = () => {
  const { colors } = useAppTheme();
  const { sendToTool, consumeHandoff } = useToolHandoff();
  const [pan, setPan] = useState('4532015112830366');

  useEffect(() => {
    const h = consumeHandoff();
    if (h?.pan) setPan(h.pan);
  }, [consumeHandoff]);

  const { info, error } = useMemo(() => {
    if (!pan.trim()) return { info: null, error: '' };
    try {
      return { info: inspectPanOrBin(pan), error: '' };
    } catch (e) {
      return { info: null, error: (e as Error).message };
    }
  }, [pan]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="PAN / BIN & Luhn Inspector" subtitle="Luhn check, TakaPay/NPSB BINs, PCI mask & SHA-256" />
        <MonoInput label="PAN or 6/8-Digit BIN" value={pan} onChangeText={setPan} keyboardType="numeric" />
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {info && (
        <>
          <ScreenCard>
            <KeyValueRow k="Card Scheme" v={info.scheme} mono={false} highlight />
            <KeyValueRow k="Luhn Check" v={info.luhnValid ? 'VALID ✓' : `INVALID (Exp ${info.expectedCheckDigit})`} highlight />
            <KeyValueRow k="BIN (6 / 8)" v={`${info.bin6} / ${info.bin8}`} />
            <KeyValueRow k="PCI Masked" v={info.maskedPci} />
            <KeyValueRow k="ISO-0 PAN Block" v={info.panBlockFormat0} />
            <KeyValueRow k="Issuer Hint" v={info.issuerHint} mono={false} />
          </ScreenCard>

          <CopyResultBox label="SHA-256 PAN Token Hash" value={info.sha256Hash} accent />

          <ScreenCard>
            <SectionTitle title="Send PAN To Tool →" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[
                { id: 'pinblock', label: 'PIN Block' },
                { id: 'visapvv', label: 'Visa PVV' },
                { id: 'cvvcalc', label: 'CVV Calc' },
                { id: 'trackgen', label: 'Track Gen' },
              ].map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    triggerHaptic(6);
                    sendToTool(t.id, {
                      sourceTool: 'panbin',
                      pan: info.luhnValid ? info.rawDigits : info.suggestedValidPan,
                    });
                  }}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: colors.accentSoft,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text style={{ fontFamily: FONT.bold, fontSize: 11.5, color: colors.accent }}>{t.label} →</Text>
                </Pressable>
              ))}
            </View>
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 5. EMVCo / BANGLAQR DECODER + GENERATOR + MOBILE CAMERA QR SCANNER
 * ============================================================================ */
export const EnhancedEmvQrScreen = () => {
  const { colors, showToast } = useAppTheme();
  const [mode, setMode] = useState<'decode' | 'generate' | 'scan'>('decode');
  const [qrText, setQrText] = useState(
    buildEmvQrPayload({
      initiationMethod: '12',
      gui: 'bd.gov.bb.banglaqr',
      merchantId: '000201099887766',
      mcc: '5411',
      currency: '050',
      amount: '1250.00',
      countryCode: 'BD',
      merchantName: 'DHAKA MART',
      merchantCity: 'DHAKA',
    }).payload
  );

  // Generator state
  const [gui, setGui] = useState('bd.gov.bb.banglaqr');
  const [merchantId, setMerchantId] = useState('000201099887766');
  const [mcc, setMcc] = useState('5411');
  const [currency, setCurrency] = useState('050');
  const [amount, setAmount] = useState('1250.00');
  const [merchantName, setMerchantName] = useState('DHAKA MART');
  const [merchantCity, setMerchantCity] = useState('DHAKA');

  const [permission, requestPermission] = useCameraPermissions();

  const decodedCrc = useMemo(() => {
    const clean = qrText.trim();
    const pos = clean.lastIndexOf('6304');
    if (pos < 0 || clean.length < pos + 8) return null;
    const expected = crc16CcittFalse(clean.substring(0, pos + 4));
    const actual = clean.substring(pos + 4, pos + 8).toUpperCase();
    return { valid: expected === actual, expected, actual };
  }, [qrText]);

  const generated = useMemo(() => {
    try {
      const built = buildEmvQrPayload({
        initiationMethod: '12',
        gui,
        merchantId,
        mcc,
        currency,
        amount,
        countryCode: currency === '050' ? 'BD' : 'US',
        merchantName,
        merchantCity,
      });
      const matrix = generateQrMatrix(built.payload);
      return { ...built, matrix, error: '' };
    } catch (e) {
      return { payload: '', crc: '', length: 0, tags: [], matrix: [] as boolean[][], error: (e as Error).message };
    }
  }, [gui, merchantId, mcc, currency, amount, merchantName, merchantCity]);

  const qrPixelSize = generated.matrix.length > 0 ? Math.max(2, Math.floor(180 / generated.matrix.length)) : 3;

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="EMVCo & BanglaQR Suite" subtitle="Decode, generate scannable QR, or scan via camera" />
        <PillTabs
          items={[
            { id: 'decode', label: 'Decode' },
            { id: 'generate', label: 'Generate QR' },
            { id: 'scan', label: 'Camera Scan' },
          ]}
          active={mode}
          onChange={setMode}
        />
      </ScreenCard>

      {mode === 'decode' && (
        <ScreenCard>
          <MonoInput label="EMVCo / BanglaQR Payload" value={qrText} onChangeText={setQrText} multiline />
          {decodedCrc && (
            <KeyValueRow
              k="CRC-16/CCITT-FALSE"
              v={`${decodedCrc.valid ? 'VALID ✓' : 'INVALID ✗'} (${decodedCrc.actual} / exp ${decodedCrc.expected})`}
              highlight
            />
          )}
        </ScreenCard>
      )}

      {mode === 'generate' && (
        <>
          <ScreenCard>
            <MonoInput label="GUI (26.00)" value={gui} onChangeText={setGui} autoCapitalize="none" />
            <MonoInput label="Merchant ID (26.01)" value={merchantId} onChangeText={setMerchantId} />
            <MonoInput label="Merchant Name (59)" value={merchantName} onChangeText={setMerchantName} />
            <MonoInput label="City (60)" value={merchantCity} onChangeText={setMerchantCity} />
            <MonoInput label="MCC (52)" value={mcc} onChangeText={setMcc} keyboardType="numeric" />
            <MonoInput label="Currency (53 — 050 BDT / 840 USD)" value={currency} onChangeText={setCurrency} keyboardType="numeric" />
            <MonoInput label="Amount (54)" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          </ScreenCard>

          {generated.error ? (
            <ErrorBanner message={generated.error} />
          ) : (
            <>
              <ScreenCard style={{ alignItems: 'center' }}>
                <View style={{ backgroundColor: '#FFFFFF', padding: 10, borderRadius: 10 }}>
                  {generated.matrix.map((row, rIdx) => (
                    <View key={rIdx} style={{ flexDirection: 'row' }}>
                      {row.map((dark, cIdx) => (
                        <View
                          key={cIdx}
                          style={{
                            width: qrPixelSize,
                            height: qrPixelSize,
                            backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                          }}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              </ScreenCard>
              <CopyResultBox label={`EMVCo QR Payload (CRC ${generated.crc})`} value={generated.payload} accent />
            </>
          )}
        </>
      )}

      {mode === 'scan' && (
        <ScreenCard>
          <SectionTitle title="Live Camera QR Scanner" subtitle="Scan any BanglaQR or EMVCo Merchant QR" />
          {Platform.OS === 'web' ? (
            <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted }}>
              Camera QR scanning runs natively on Android &amp; iOS devices (Expo Go / Dev Build). On web, paste the QR payload in the Decode tab.
            </Text>
          ) : !permission?.granted ? (
            <ActionButton label="Grant Camera Permission" onPress={() => requestPermission()} />
          ) : (
            <View style={{ height: 260, borderRadius: 12, overflow: 'hidden' }}>
              <CameraView
                style={{ flex: 1 }}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => {
                  if (data) {
                    triggerHaptic(12);
                    setQrText(data);
                    setMode('decode');
                    showToast('QR scanned & decoded!', 'success');
                  }
                }}
              />
            </View>
          )}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 6. ENHANCED DUKPT (3DES X9.24-1 + AES X9.24-3 + VISUAL KSN DECODER)
 * ============================================================================ */
export const EnhancedDukptScreen = () => {
  const [std, setStd] = useState<'3des' | 'aes'>('3des');
  const [bdk, setBdk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [ksn, setKsn] = useState('FFFF9876543210E00008');
  const [keys, setKeys] = useState<{ label: string; val: string; kcv: string }[]>([]);
  const [error, setError] = useState('');

  const ksnInfo = useMemo(() => {
    try {
      return decodeKsnBits(ksn, std === 'aes' ? 'AES-12B' : '3DES-10B');
    } catch {
      return null;
    }
  }, [ksn, std]);

  const handleDerive = () => {
    setError('');
    try {
      if (std === '3des') {
        const r = deriveDukpt3Des({ bdk, ksn });
        setKeys([
          { label: 'IPEK', val: r.ipek, kcv: r.ipekKcv },
          { label: 'Session Key', val: r.sessionKey, kcv: r.sessionKeyKcv },
          { label: 'PIN Key (PEK)', val: r.pinKey, kcv: r.pinKeyKcv },
          { label: 'MAC Request Key', val: r.macRequestKey, kcv: r.macRequestKeyKcv },
          { label: 'Data Request Key', val: r.dataRequestKey, kcv: r.dataRequestKeyKcv },
        ]);
      } else {
        const r = deriveDukptAes({ bdk, ksn });
        setKeys([
          { label: `AES-${r.keyLengthBits} Initial Key`, val: r.initialKey, kcv: r.initialKeyKcv },
          { label: 'Intermediate Key', val: r.intermediateKey, kcv: r.intermediateKeyKcv },
          { label: 'AES PIN Key', val: r.pinKey, kcv: r.pinKeyKcv },
          { label: 'AES MAC Gen Key', val: r.macGenKey, kcv: r.macGenKeyKcv },
          { label: 'AES Data Enc Key', val: r.dataEncryptKey, kcv: r.dataEncryptKeyKcv },
        ]);
      }
    } catch (e) {
      setError((e as Error).message);
      setKeys([]);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="DUKPT (3DES & AES) + KSN" subtitle="ANSI X9.24-1 (3DES) & X9.24-3 (AES)" />
        <View style={{ marginBottom: 10 }}>
          <PillTabs
            items={[
              { id: '3des', label: '3DES (X9.24-1)' },
              { id: 'aes', label: 'AES (X9.24-3)' },
            ]}
            active={std}
            onChange={(next) => {
              setStd(next);
              setKeys([]);
              setKsn(next === 'aes' ? '123456789012345600000001' : 'FFFF9876543210E00008');
            }}
          />
        </View>
        <MonoInput label="BDK Hex" value={bdk} onChangeText={setBdk} />
        <MonoInput label={std === 'aes' ? 'KSN (24 hex / 12B)' : 'KSN (20 hex / 10B)'} value={ksn} onChangeText={setKsn} />
        <ActionButton label={`Derive ${std.toUpperCase()} Keys`} onPress={handleDerive} />
      </ScreenCard>

      {ksnInfo && (
        <ScreenCard>
          <SectionTitle title={`Visual KSN (${ksnInfo.standard})`} subtitle={`Budget left: ${ksnInfo.remainingPercent}%`} />
          <KeyValueRow k="Key Set / BDK ID" v={ksnInfo.keySetId} />
          <KeyValueRow k="Device ID" v={ksnInfo.deviceId} />
          <KeyValueRow k="Tx Counter" v={`${ksnInfo.counter} (0x${ksnInfo.counterHex})`} highlight />
        </ScreenCard>
      )}

      {error ? <ErrorBanner message={error} /> : null}
      {keys.map((k) => (
        <CopyResultBox key={k.label} label={`${k.label} · KCV ${k.kcv}`} value={k.val} accent={k.label.includes('PIN')} />
      ))}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 7. ENHANCED TR-31 KEY BLOCK BUILDER & VERIFIER (VERSIONS B & D)
 * ============================================================================ */
export const EnhancedTr31Screen = () => {
  const [mode, setMode] = useState<'build' | 'verify'>('build');
  const [version, setVersion] = useState<'B' | 'D'>('D');
  const [kbpk, setKbpk] = useState('89E88CF7931444F334BD7547FC3F380C');
  const [plainKey, setPlainKey] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [blockInput, setBlockInput] = useState('');
  const [resultBlock, setResultBlock] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');

  const handleRun = () => {
    setError('');
    try {
      if (mode === 'build') {
        const res = buildTr31KeyBlock({
          version,
          kbpkHex: kbpk,
          keyHex: plainKey,
          keyUsage: 'P0',
          algorithm: version === 'D' ? 'A' : 'T',
          modeOfUse: 'B',
        });
        setResultBlock(res.keyBlock);
        setBlockInput(res.keyBlock);
        setDetails(`KCV ${res.keyKcv} · KBEK ${res.kbek.slice(0, 12)}…`);
      } else {
        const res = verifyAndUnwrapTr31(blockInput, kbpk);
        setResultBlock(res.recoveredKey);
        setDetails(`MAC: ${res.macValid ? 'VALID ✓' : 'INVALID ✗'} · KCV ${res.recoveredKeyKcv}`);
      }
    } catch (e) {
      setError((e as Error).message);
      setResultBlock('');
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="TR-31 Builder & Verifier" subtitle="ANSI X9.143 Version B (TDES) & D (AES)" />
        <View style={{ gap: 8, marginBottom: 10 }}>
          <PillTabs
            items={[
              { id: 'build', label: 'Build & Wrap' },
              { id: 'verify', label: 'Verify & Unwrap' },
            ]}
            active={mode}
            onChange={setMode}
          />
          {mode === 'build' && (
            <PillTabs
              items={[
                { id: 'D', label: 'Version D (AES)' },
                { id: 'B', label: 'Version B (TDES)' },
              ]}
              active={version}
              onChange={setVersion}
            />
          )}
        </View>
        <MonoInput label="KBPK Hex" value={kbpk} onChangeText={setKbpk} />
        {mode === 'build' ? (
          <MonoInput label="Plaintext Key Hex" value={plainKey} onChangeText={setPlainKey} />
        ) : (
          <MonoInput label="TR-31 Key Block" value={blockInput} onChangeText={setBlockInput} multiline />
        )}
        <ActionButton label={mode === 'build' ? `Wrap Version ${version}` : 'Verify MAC & Unwrap'} onPress={handleRun} />
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}
      {resultBlock ? (
        <CopyResultBox
          label={mode === 'build' ? 'Wrapped TR-31 Key Block' : 'Recovered Plaintext Key'}
          value={resultBlock}
          subtext={details}
          accent
        />
      ) : null}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 8. BATCH GENERATOR (MOBILE) & 9. SAVED TEST PROFILES (MOBILE)
 * ============================================================================ */
export const BatchGeneratorScreen = () => {
  const { showToast } = useAppTheme();
  const [scheme, setScheme] = useState('visa');
  const [countStr, setCountStr] = useState('15');
  const [rows, setRows] = useState(() => generateBatchCards({ scheme: 'visa', count: 10 }));

  const handleGen = () => {
    const n = Math.max(1, Math.min(200, parseInt(countStr, 10) || 10));
    setRows(generateBatchCards({ scheme, count: n }));
  };

  const handleCopyCsv = async () => {
    const csv = ['PAN,Expiry,CVV,PIN,PINBlock0,PVV,Track2', ...rows.map((r) => `${r.pan},${r.expiry},${r.cvv},${r.pin},${r.pinBlockFormat0},${r.pvv},${r.track2}`)].join('\n');
    await Clipboard.setStringAsync(csv);
    showToast(`Copied ${rows.length} CSV rows`, 'success');
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="Batch Test Data Generator" subtitle="Generate bulk Luhn cards, CVV, PVV & PIN blocks" />
        <View style={{ marginBottom: 10 }}>
          <PillTabs
            items={[
              { id: 'visa', label: 'Visa' },
              { id: 'mastercard', label: 'Mastercard' },
              { id: 'takapay', label: 'TakaPay' },
              { id: 'amex', label: 'Amex' },
            ]}
            active={scheme}
            onChange={setScheme}
          />
        </View>
        <MonoInput label="Count (1–200)" value={countStr} onChangeText={setCountStr} keyboardType="numeric" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label="Generate Batch" onPress={handleGen} style={{ flex: 1 }} />
          <ActionButton label="Copy CSV" variant="secondary" onPress={handleCopyCsv} />
        </View>
      </ScreenCard>

      <ScreenCard>
        <SectionTitle title={`Preview (${rows.length} rows)`} />
        {rows.slice(0, 15).map((r) => (
          <KeyValueRow key={r.index} k={`#${r.index} · ${r.pan}`} v={`CVV ${r.cvv} · PIN ${r.pin}`} />
        ))}
      </ScreenCard>
    </ScreenScroll>
  );
};

export const SavedProfilesScreen = () => {
  const { colors, showToast } = useAppTheme();
  const { sendToTool } = useToolHandoff();
  const [profiles, setProfiles] = useState<SavedTestProfile[]>(DEFAULT_PROFILES);
  const [name, setName] = useState('');
  const [pan, setPan] = useState('4532015112830366');
  const [pin, setPin] = useState('1234');
  const [importJson, setImportJson] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(PROFILES_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) setProfiles(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const persist = (next: SavedTestProfile[]) => {
    setProfiles(next);
    AsyncStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const item: SavedTestProfile = {
      id: `p-${Date.now()}`,
      name: name.trim(),
      description: 'Saved mobile test profile',
      createdAt: new Date().toISOString(),
      pan: pan.trim() || undefined,
      pin: pin.trim() || undefined,
    };
    persist([item, ...profiles]);
    setName('');
    showToast(`Saved "${item.name}"`, 'success');
  };

  const handleExport = async () => {
    await Clipboard.setStringAsync(serializeProfiles(profiles));
    showToast('Copied profiles JSON', 'success');
  };

  const handleImport = () => {
    try {
      const arr = parseImportedProfiles(importJson);
      persist([...arr, ...profiles]);
      setImportJson('');
      showToast(`Imported ${arr.length} profile(s)`, 'success');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="Saved Test Profiles" subtitle="Store reusable sandbox test vectors & export/import JSON" />
        <MonoInput label="Profile Name" value={name} onChangeText={setName} autoCapitalize="words" placeholder="Visa Sandbox Auth" />
        <MonoInput label="Test PAN" value={pan} onChangeText={setPan} keyboardType="numeric" />
        <MonoInput label="Test PIN" value={pin} onChangeText={setPin} keyboardType="numeric" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label="Save Profile" onPress={handleSave} style={{ flex: 1 }} />
          <ActionButton label="Copy JSON" variant="secondary" onPress={handleExport} />
        </View>
      </ScreenCard>

      {profiles.map((p) => (
        <ScreenCard key={p.id}>
          <SectionTitle title={p.name} subtitle={p.description} />
          {p.pan && <KeyValueRow k="PAN" v={p.pan} />}
          {p.pin && <KeyValueRow k="PIN" v={p.pin} />}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <Pressable
              onPress={() => sendToTool('pinblock', { sourceTool: 'profiles', pan: p.pan, pin: p.pin, keyHex: p.zpkHex })}
              style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.accentSoft }}
            >
              <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: colors.accent }}>→ PIN Block</Text>
            </Pressable>
            <Pressable
              onPress={() => sendToTool('panbin', { sourceTool: 'profiles', pan: p.pan })}
              style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.accentSoft }}
            >
              <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: colors.accent }}>→ PAN/BIN</Text>
            </Pressable>
            {p.de55Hex && (
              <Pressable
                onPress={() => sendToTool('de55inspector', { sourceTool: 'profiles', tlvHex: p.de55Hex })}
                style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.successSoft }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: colors.success }}>→ DE 55</Text>
              </Pressable>
            )}
          </View>
        </ScreenCard>
      ))}

      <ScreenCard>
        <SectionTitle title="Import Profiles JSON" />
        <MonoInput label="Paste JSON" value={importJson} onChangeText={setImportJson} multiline autoCapitalize="none" />
        <ActionButton label="Import JSON" variant="secondary" onPress={handleImport} />
      </ScreenCard>
    </ScreenScroll>
  );
};
