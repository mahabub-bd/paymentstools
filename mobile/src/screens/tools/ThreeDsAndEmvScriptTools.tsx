import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import {
  ISSUER_SCRIPT_COMMANDS,
  buildArpcTag91,
  buildIssuerScript,
  deriveEmvKeys,
  type ArpcMethod,
  type IssuerScriptCommandType,
  type IssuerScriptTag,
  type SessionKeyMethod,
  type UdkOption,
} from '../../../../src/utils/emvKeyDerivationScript';
import {
  THREE_DS_SAMPLES,
  decodeBase64OrHexCavv,
  decodeEci,
  inspectThreeDsMessage,
  type ThreeDsScheme,
} from '../../../../src/utils/threeDsInspector';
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
} from '../../components/UiPrimitives';
import { FONT } from '../../fonts';
import { useToolHandoff } from '../../handoff';
import { useAppTheme } from '../../theme';

/* ============================================================================
 * 1. 3DS 2.x (EMV 3-D SECURE) INSPECTOR — MOBILE
 * ============================================================================ */
export const ThreeDsInspectorScreen = () => {
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<'json' | 'quick'>('json');
  const [rawJson, setRawJson] = useState(THREE_DS_SAMPLES.ares_y.json);
  const [quickScheme, setQuickScheme] = useState<ThreeDsScheme>('visa');
  const [quickEci, setQuickEci] = useState('05');
  const [quickCavv, setQuickCavv] = useState('AAIBAgE3hZJxIhQAAAEAAAAAAAA=');

  const inspection = useMemo(() => {
    try {
      return { res: inspectThreeDsMessage(rawJson), err: '' };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [rawJson]);

  const quickEciInfo = useMemo(() => decodeEci(quickEci || '05', quickScheme), [quickEci, quickScheme]);
  const quickCavvRes = useMemo(() => {
    if (!quickCavv.trim()) return { info: null, err: '' };
    try {
      return { info: decodeBase64OrHexCavv(quickCavv, quickScheme), err: '' };
    } catch (e) {
      return { info: null, err: (e as Error).message };
    }
  }, [quickCavv, quickScheme]);

  const res = inspection.res;

  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: 'json', label: 'JSON Inspector' },
          { id: 'quick', label: 'ECI & CAVV' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'json' ? (
        <>
          <ScreenCard>
            <SectionTitle title="3DS 2.x Message Payload" subtitle="AReq / ARes / CReq / CRes / RReq / RRes JSON" />
            <PillTabs
              items={Object.entries(THREE_DS_SAMPLES).map(([id, s]) => ({ id, label: s.label }))}
              active=""
              onChange={(id) => {
                const sample = THREE_DS_SAMPLES[id];
                if (sample) setRawJson(sample.json);
              }}
            />
            <View style={{ height: 8 }} />
            <MonoInput
              label="3DS JSON"
              value={rawJson}
              onChangeText={setRawJson}
              multiline
              autoCapitalize="none"
              placeholder='{"messageType":"ARes","messageVersion":"2.2.0",...}'
            />
          </ScreenCard>

          {inspection.err ? <ErrorBanner message={inspection.err} /> : null}

          {res && (
            <>
              <ScreenCard>
                <SectionTitle
                  title={`${res.messageType} · v${res.messageVersion}`}
                  subtitle={res.schemeLabel}
                />
                <KeyValueRow k="Validation" v={res.issues.length === 0 ? 'Valid Structure ✓' : `${res.issues.length} issue(s)`} highlight={res.issues.length === 0} mono={false} />
                {res.formattedAmount ? <KeyValueRow k="Amount" v={res.formattedAmount} highlight /> : null}
                {res.deviceChannelLabel ? <KeyValueRow k="Channel" v={res.deviceChannelLabel} mono={false} /> : null}
                {res.messageCategoryLabel ? <KeyValueRow k="Category" v={res.messageCategoryLabel} mono={false} /> : null}
              </ScreenCard>

              {res.issues.length > 0 && (
                <ScreenCard>
                  <SectionTitle title="Validation Warnings" />
                  {res.issues.map((iss, i) => (
                    <Text
                      key={i}
                      style={{
                        fontFamily: FONT.medium,
                        fontSize: 11.5,
                        color: iss.severity === 'error' ? colors.danger : colors.warning,
                        marginBottom: 4,
                      }}
                    >
                      [{iss.severity.toUpperCase()}] {iss.field}: {iss.message}
                    </Text>
                  ))}
                </ScreenCard>
              )}

              {res.transStatusInfo && (
                <ScreenCard>
                  <SectionTitle
                    title={`transStatus: ${res.transStatusInfo.code}`}
                    subtitle={res.transStatusInfo.title}
                  />
                  <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
                    {res.transStatusInfo.description}
                  </Text>
                  {res.transStatusReasonCode ? (
                    <KeyValueRow
                      k={`Reason (${res.transStatusReasonCode})`}
                      v={res.transStatusReasonMeaning || ''}
                      mono={false}
                      highlight
                    />
                  ) : null}
                </ScreenCard>
              )}

              {res.eciInfo && (
                <ScreenCard>
                  <SectionTitle
                    title={`ECI ${res.eciInfo.eci} — ${res.eciInfo.liabilityLabel}`}
                    subtitle={res.eciInfo.schemeLabel}
                  />
                  <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
                    {res.eciInfo.meaning}
                  </Text>
                </ScreenCard>
              )}

              {res.cavvInfo && (
                <>
                  <CopyResultBox
                    accent
                    label={`Decoded CAVV/AAV (${res.cavvInfo.byteLength}B Hex)`}
                    value={res.cavvInfo.hex}
                    subtext={`${res.cavvInfo.schemeFormat} · ${res.cavvInfo.versionHint}`}
                  />
                  <ScreenCard>
                    <SectionTitle title="CAVV / AAV Breakdown" />
                    {res.cavvInfo.fields.map((f, idx) => (
                      <KeyValueRow key={idx} k={f.label} v={f.note ? `${f.value} (${f.note})` : f.value} mono={idx === 0} />
                    ))}
                  </ScreenCard>
                </>
              )}

              {(res.ids.length > 0 || res.keyFields.length > 0) && (
                <ScreenCard>
                  <SectionTitle title="IDs & Metadata" />
                  {res.ids.map((id) => (
                    <KeyValueRow key={id.label} k={id.label} v={`${id.value} ${id.validUuid ? '✓' : '✗'}`} />
                  ))}
                  {res.keyFields.map((kf) => (
                    <KeyValueRow key={kf.label} k={kf.label} v={kf.value} />
                  ))}
                </ScreenCard>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <ScreenCard>
            <SectionTitle title="ECI Liability Shift Decoder" />
            <PillTabs
              items={[
                { id: 'visa', label: 'Visa' },
                { id: 'mastercard', label: 'Mastercard' },
                { id: 'amex', label: 'Amex' },
                { id: 'jcb', label: 'JCB' },
                { id: 'unionpay', label: 'UnionPay' },
                { id: 'discover', label: 'Discover' },
              ]}
              active={quickScheme}
              onChange={(s) => setQuickScheme(s as ThreeDsScheme)}
            />
            <View style={{ height: 8 }} />
            <MonoInput label="ECI Code (2 digits)" keyboardType="numeric" maxLength={2} value={quickEci} onChangeText={setQuickEci} />
            <KeyValueRow k="Liability Shift" v={quickEciInfo.liabilityLabel} mono={false} highlight />
            <KeyValueRow k="Meaning" v={quickEciInfo.meaning} mono={false} />
          </ScreenCard>

          <ScreenCard>
            <SectionTitle title="Base64 / Hex CAVV & AAV Decoder" />
            <MonoInput
              label="Authentication Value (Base64 or 40-Hex)"
              value={quickCavv}
              onChangeText={setQuickCavv}
              autoCapitalize="none"
            />
          </ScreenCard>
          {quickCavvRes.err ? <ErrorBanner message={quickCavvRes.err} /> : null}
          {quickCavvRes.info && (
            <>
              <CopyResultBox accent label="Decoded CAVV Hex" value={quickCavvRes.info.hex} />
              <ScreenCard>
                {quickCavvRes.info.fields.map((f, idx) => (
                  <KeyValueRow key={idx} k={f.label} v={f.note ? `${f.value} (${f.note})` : f.value} mono={idx === 0} />
                ))}
              </ScreenCard>
            </>
          )}
        </>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 2. EMV KEY DERIVATION (UDK & SESSION KEYS) + ISSUER SCRIPT BUILDER — MOBILE
 * ============================================================================ */
export const EmvKeyScriptScreen = () => {
  const { colors } = useAppTheme();
  const { consumeHandoff, sendToTool } = useToolHandoff();
  const [tab, setTab] = useState<'keys' | 'script'>('keys');

  const [imkAc, setImkAc] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [imkSmi, setImkSmi] = useState('11111111111111112222222222222222');
  const [imkSmc, setImkSmc] = useState('33333333333333334444444444444444');
  const [pan, setPan] = useState('6400000012345677');
  const [psn, setPsn] = useState('00');
  const [atc, setAtc] = useState('0042');
  const [un, setUn] = useState('1A2B3C4D');
  const [udkOpt, setUdkOpt] = useState<UdkOption>('A');
  const [skMethod, setSkMethod] = useState<SessionKeyMethod>('EMV_CSK');

  const [arqc, setArqc] = useState('4D8E7A21C091F4B2');
  const [arpcMethod, setArpcMethod] = useState<ArpcMethod>('1');
  const [arcHex, setArcHex] = useState('3030');
  const [csuHex, setCsuHex] = useState('00820000');
  const [scriptTag, setScriptTag] = useState<IssuerScriptTag>('72');
  const [cmdType, setCmdType] = useState<IssuerScriptCommandType>('pin_unblock');
  const [scriptId, setScriptId] = useState('00000001');
  const [newPin, setNewPin] = useState('4321');
  const [macLen, setMacLen] = useState<4 | 8>(4);

  useEffect(() => {
    const h = consumeHandoff();
    if (h?.pan) setPan(h.pan);
  }, [consumeHandoff]);

  const derived = useMemo(() => {
    try {
      return {
        res: deriveEmvKeys({
          imkAcHex: imkAc,
          imkSmiHex: imkSmi,
          imkSmcHex: imkSmc,
          pan,
          psn,
          atcHex: atc,
          unHex: un,
          udkOption: udkOpt,
          sessionMethod: skMethod,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [imkAc, imkSmi, imkSmc, pan, psn, atc, un, udkOpt, skMethod]);

  const arpcOut = useMemo(() => {
    if (!derived.res) return { res: null, err: derived.err };
    try {
      return {
        res: buildArpcTag91({
          method: arpcMethod,
          skAcHex: derived.res.ac.sessionKeyHex,
          arqcHex: arqc,
          arcHex,
          csuHex,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [derived.res, derived.err, arpcMethod, arqc, arcHex, csuHex]);

  const scriptOut = useMemo(() => {
    if (!derived.res?.smi) return { res: null, err: 'Provide IMK-SMI in Key Derivation tab' };
    try {
      return {
        res: buildIssuerScript({
          scriptTag,
          commandType: cmdType,
          scriptIdHex: scriptId,
          skSmiHex: derived.res.smi.sessionKeyHex,
          skSmcHex: derived.res.smc?.sessionKeyHex,
          atcHex: atc,
          arqcHex: arqc,
          newPin,
          macLengthBytes: macLen,
          tag91Tlv: arpcOut.res?.tag91Tlv,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [derived.res, scriptTag, cmdType, scriptId, atc, arqc, newPin, macLen, arpcOut.res]);

  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: 'keys', label: '1. UDK & Session Keys' },
          { id: 'script', label: '2. ARPC & Scripts' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'keys' ? (
        <>
          <ScreenCard>
            <SectionTitle title="EMV Master Keys & Card Data" subtitle="Derive UDK (Opt A/B) & SK-AC/SMI/SMC" />
            <MonoInput label="IMK-AC (32 hex)" value={imkAc} onChangeText={setImkAc} />
            <MonoInput label="IMK-SMI (Integrity / MAC)" value={imkSmi} onChangeText={setImkSmi} />
            <MonoInput label="IMK-SMC (Confidentiality / PIN)" value={imkSmc} onChangeText={setImkSmc} />
            <MonoInput label="PAN (Tag 5A)" keyboardType="numeric" value={pan} onChangeText={setPan} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <MonoInput label="PSN (5F34)" keyboardType="numeric" maxLength={2} value={psn} onChangeText={setPsn} />
              </View>
              <View style={{ flex: 1 }}>
                <MonoInput label="ATC (9F36)" maxLength={4} value={atc} onChangeText={setAtc} />
              </View>
            </View>
            <View style={{ gap: 6, marginTop: 2 }}>
              <PillTabs
                items={[
                  { id: 'A', label: 'UDK Option A' },
                  { id: 'B', label: 'UDK Option B (SHA-1)' },
                ]}
                active={udkOpt}
                onChange={setUdkOpt}
              />
              <PillTabs
                items={[
                  { id: 'EMV_CSK', label: 'EMV CSK' },
                  { id: 'MCHIP_UN', label: 'M/Chip (UN)' },
                  { id: 'VISA_CVN10', label: 'Visa CVN10' },
                ]}
                active={skMethod}
                onChange={setSkMethod}
              />
            </View>
            {skMethod === 'MCHIP_UN' && (
              <View style={{ marginTop: 8 }}>
                <MonoInput label="Unpredictable Number (9F37)" maxLength={8} value={un} onChangeText={setUn} />
              </View>
            )}
          </ScreenCard>

          {derived.err ? <ErrorBanner message={derived.err} /> : null}
          {derived.res && (
            <>
              <CopyResultBox
                label={`UDK-AC (KCV ${derived.res.ac.udkKcv})`}
                value={derived.res.ac.udkHex}
              />
              <CopyResultBox
                accent
                label={`SK-AC (KCV ${derived.res.ac.sessionKeyKcv})`}
                value={derived.res.ac.sessionKeyHex}
              />
              {derived.res.smi && (
                <CopyResultBox
                  accent
                  label={`SK-SMI (KCV ${derived.res.smi.sessionKeyKcv})`}
                  value={derived.res.smi.sessionKeyHex}
                  subtext={`UDK-SMI: ${derived.res.smi.udkHex} (KCV ${derived.res.smi.udkKcv})`}
                />
              )}
              {derived.res.smc && (
                <CopyResultBox
                  label={`SK-SMC (KCV ${derived.res.smc.sessionKeyKcv})`}
                  value={derived.res.smc.sessionKeyHex}
                  subtext={`UDK-SMC: ${derived.res.smc.udkHex} (KCV ${derived.res.smc.udkKcv})`}
                />
              )}
              <ActionButton label="Use Keys in ARPC & Issuer Script Builder →" onPress={() => setTab('script')} />
            </>
          )}
        </>
      ) : (
        <>
          <ScreenCard>
            <SectionTitle title="Tag 91 — ARPC Builder" subtitle="Uses derived SK-AC" />
            <MonoInput label="ARQC (Tag 9F26, 16 hex)" maxLength={16} value={arqc} onChangeText={setArqc} />
            <PillTabs
              items={[
                { id: '1', label: 'ARPC Method 1 (ARC)' },
                { id: '2', label: 'ARPC Method 2 (CSU)' },
              ]}
              active={arpcMethod}
              onChange={setArpcMethod}
            />
            <View style={{ height: 8 }} />
            {arpcMethod === '1' ? (
              <MonoInput label="ARC Hex (e.g. 3030 = '00')" maxLength={4} value={arcHex} onChangeText={setArcHex} />
            ) : (
              <MonoInput label="CSU Hex (4 bytes, 8 hex)" maxLength={8} value={csuHex} onChangeText={setCsuHex} />
            )}
          </ScreenCard>
          {arpcOut.err ? <ErrorBanner message={arpcOut.err} /> : null}
          {arpcOut.res && (
            <CopyResultBox
              accent
              label="Tag 91 TLV (Issuer Auth Data)"
              value={arpcOut.res.tag91Tlv}
              subtext={`ARPC: ${arpcOut.res.arpcHex}`}
            />
          )}

          <ScreenCard>
            <SectionTitle title="Tag 71 / 72 — Issuer Script Builder" subtitle="Retail MAC with SK-SMI" />
            <View style={{ gap: 6, marginBottom: 8 }}>
              <PillTabs
                items={[
                  { id: '71', label: 'Tag 71 (Before 2nd GAC)' },
                  { id: '72', label: 'Tag 72 (After 2nd GAC)' },
                ]}
                active={scriptTag}
                onChange={setScriptTag}
              />
              <PillTabs
                items={(Object.keys(ISSUER_SCRIPT_COMMANDS) as IssuerScriptCommandType[]).map((k) => ({
                  id: k,
                  label: ISSUER_SCRIPT_COMMANDS[k].label.split(' (')[0],
                }))}
                active={cmdType}
                onChange={setCmdType}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <MonoInput label="Script ID (9F18)" maxLength={8} value={scriptId} onChangeText={setScriptId} />
              </View>
              <View style={{ flex: 1 }}>
                <MonoInput
                  label="MAC Bytes (4 or 8)"
                  keyboardType="numeric"
                  maxLength={1}
                  value={String(macLen)}
                  onChangeText={(v) => setMacLen(v === '8' ? 8 : 4)}
                />
              </View>
            </View>
            {cmdType === 'pin_change' && (
              <MonoInput label="New PIN (Encrypted with SK-SMC)" keyboardType="numeric" maxLength={12} value={newPin} onChangeText={setNewPin} />
            )}
          </ScreenCard>

          {scriptOut.err ? <ErrorBanner message={scriptOut.err} /> : null}
          {scriptOut.res && (
            <>
              <CopyResultBox
                label={`Tag 86 APDU (MAC: ${scriptOut.res.macHex})`}
                value={scriptOut.res.fullApduHex}
              />
              <CopyResultBox
                accent
                label={`Wrapped Tag ${scriptOut.res.scriptTag} Script TLV`}
                value={scriptOut.res.scriptTlv}
              />
              {scriptOut.res.combinedDe55ResponseHex && (
                <>
                  <CopyResultBox
                    accent
                    label="Combined DE 55 Response (Tag 91 + Script)"
                    value={scriptOut.res.combinedDe55ResponseHex}
                  />
                  <ActionButton
                    label="Inspect in DE 55 Inspector →"
                    variant="secondary"
                    onPress={() =>
                      sendToTool('de55inspector', {
                        sourceTool: 'emvkeyscript',
                        tlvHex: scriptOut.res!.combinedDe55ResponseHex!,
                      })
                    }
                  />
                </>
              )}
              <ScreenCard>
                <SectionTitle title="MAC & TLV Trace" />
                {scriptOut.res.steps.map((s, idx) => (
                  <Text key={idx} style={{ fontFamily: MONO_FONT, fontSize: 10.5, color: colors.textSecondary, marginBottom: 4 }}>
                    {s}
                  </Text>
                ))}
              </ScreenCard>
            </>
          )}
        </>
      )}
    </ScreenScroll>
  );
};
