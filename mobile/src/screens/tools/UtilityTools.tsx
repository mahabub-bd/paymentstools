import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { cleanHex, isValidHex, xorHex } from '../../../../src/utils/paymentCrypto';
import { useToolHandoff } from '../../handoff';
import {
  ActionButton,
  CopyResultBox,
  ErrorBanner,
  KeyValueRow,
  MonoInput,
  NETWORK_LOGOS,
  NativePaymentCard,
  PillTabs,
  ScreenCard,
  ScreenScroll,
  type NativeNetworkId,
} from '../../components/UiPrimitives';

const NETWORKS: Record<NativeNetworkId, { label: string; bin: string; len: number; cvvLen: number }> = {
  visa: { label: 'Visa', bin: '480177', len: 16, cvvLen: 3 },
  mastercard: { label: 'Mastercard', bin: '512345', len: 16, cvvLen: 3 },
  amex: { label: 'Amex', bin: '378282', len: 15, cvvLen: 4 },
  takapay: { label: 'TakaPay', bin: '640000', len: 16, cvvLen: 3 },
  unionpay: { label: 'UnionPay', bin: '620000', len: 16, cvvLen: 3 },
  jcb: { label: 'JCB', bin: '353011', len: 16, cvvLen: 3 },
  discover: { label: 'Discover', bin: '601100', len: 16, cvvLen: 3 },
};

const calcLuhn = (partial: string): string => {
  let sum = 0;
  for (let i = partial.length - 1; i >= 0; i--) {
    let d = parseInt(partial[i], 10);
    if ((partial.length - 1 - i) % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return String((10 - (sum % 10)) % 10);
};

const genPan = (bin: string, targetLen: number): string => {
  let p = bin.replace(/\D/g, '');
  if (p.length >= targetLen) p = p.slice(0, targetLen - 1);
  while (p.length < targetLen - 1) p += Math.floor(Math.random() * 10);
  return p + calcLuhn(p);
};

/* ===================== 1. CARD GENERATOR ===================== */
export const CardGeneratorScreen = () => {
  const { sendToTool } = useToolHandoff();
  const [net, setNet] = useState<NativeNetworkId>('visa');
  const [bin, setBin] = useState('');
  const [card, setCard] = useState({ pan: '', expiry: '12/28', yymm: '2812', cvv: '123', sc: '226', holder: 'RAHMAN AHMED' });
  const [flipped, setFlipped] = useState(false);

  const generate = useCallback(
    (networkId: NativeNetworkId = net, customBin: string = bin) => {
      const cfg = NETWORKS[networkId];
      const pan = genPan(customBin || cfg.bin, cfg.len);
      const cvv = Array.from({ length: cfg.cvvLen }, () => Math.floor(Math.random() * 10)).join('');
      const names = ['RAHMAN AHMED', 'TANVIR HASAN', 'FATEMA AKTER', 'IMRAN HOSSAIN', 'NAHID CHOWDHURY'];
      const holder = names[Math.floor(Math.random() * names.length)];
      setCard({ pan, expiry: '12/28', yymm: '2812', cvv, sc: '226', holder });
    },
    [net, bin]
  );

  useEffect(() => {
    generate('visa', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t2 = `;${card.pan}=${card.yymm}${card.sc}00000${card.cvv}00000?`;

  return (
    <ScreenScroll>
      <PillTabs
        items={(Object.keys(NETWORKS) as NativeNetworkId[]).map((id) => ({
          id,
          label: NETWORKS[id].label,
          logo: NETWORK_LOGOS[id],
        }))}
        active={net}
        onChange={(id) => {
          setNet(id);
          setBin('');
          generate(id, '');
        }}
      />
      <NativePaymentCard
        network={net}
        pan={card.pan}
        holder={card.holder}
        expiry={card.expiry}
        cvv={card.cvv}
        serviceCode={card.sc}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
      />
      <ScreenCard>
        <MonoInput label="Custom BIN (Optional)" keyboardType="numeric" value={bin} onChangeText={(v) => setBin(v.replace(/\D/g, ''))} placeholder={`Default: ${NETWORKS[net].bin}`} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label="Generate New Card" onPress={() => generate(net, bin)} style={{ flex: 1 }} />
          <ActionButton label={flipped ? 'Front' : 'Back'} variant="secondary" onPress={() => setFlipped((f) => !f)} />
        </View>
      </ScreenCard>
      <CopyResultBox accent label="PAN (Luhn Verified)" value={card.pan} />
      <CopyResultBox label="Track 2 Equivalent" value={t2} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <ActionButton
          label="Send to PIN Block"
          variant="secondary"
          onPress={() => sendToTool('pinblock', { sourceTool: 'Card Generator', pan: card.pan })}
          style={{ flex: 1 }}
        />
        <ActionButton
          label="Send to PAN/BIN"
          variant="secondary"
          onPress={() => sendToTool('panbin', { sourceTool: 'Card Generator', pan: card.pan })}
          style={{ flex: 1 }}
        />
      </View>
    </ScreenScroll>
  );
};

/* ===================== 2. TRACK GENERATOR ===================== */
export const TrackGeneratorScreen = () => {
  const [net, setNet] = useState<NativeNetworkId>('visa');
  const [bin, setBin] = useState('480177');
  const [holder, setHolder] = useState('BD USER');
  const [yymm, setYymm] = useState('2812');
  const [sc, setSc] = useState('226');
  const [cvv, setCvv] = useState('123');
  const [pvv, setPvv] = useState('2460');
  const [disc, setDisc] = useState('1246012300000');
  const [pan, setPan] = useState('');
  const [flipped, setFlipped] = useState(false);

  const rebuild = useCallback(
    (newPan?: string) => {
      const cfg = NETWORKS[net];
      setPan(newPan || genPan(bin || cfg.bin, cfg.len));
    },
    [net, bin]
  );

  useEffect(() => {
    rebuild();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const expiryDisplay = yymm.length === 4 ? `${yymm.slice(2, 4)}/${yymm.slice(0, 2)}` : '12/28';
  const parts = holder.trim().toUpperCase().split(/\s+/);
  const t1Name = parts.length > 1 ? `${parts[parts.length - 1]}/${parts.slice(0, -1).join(' ')}` : `${parts[0] || 'USER'}/`;
  const track1 = `%B${pan}^${t1Name}^${yymm}${sc}${disc}?`;
  const track2 = `;${pan}=${yymm}${sc}${disc.slice(0, Math.max(0, 37 - pan.length - 8))}?`;
  const de35 = track2.slice(1, -1).replace('=', 'D');

  return (
    <ScreenScroll>
      <PillTabs
        items={(Object.keys(NETWORKS) as NativeNetworkId[]).map((id) => ({
          id,
          label: NETWORKS[id].label,
          logo: NETWORK_LOGOS[id],
        }))}
        active={net}
        onChange={(id) => {
          setNet(id);
          setBin(NETWORKS[id].bin);
          setPan(genPan(NETWORKS[id].bin, NETWORKS[id].len));
        }}
      />
      <NativePaymentCard
        network={net}
        pan={pan}
        holder={holder}
        expiry={expiryDisplay}
        cvv={cvv}
        pvv={pvv}
        serviceCode={sc}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
      />
      <ScreenCard>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><MonoInput label="BIN" keyboardType="numeric" value={bin} onChangeText={setBin} /></View>
          <View style={{ width: 96 }}><MonoInput label="YYMM" keyboardType="numeric" maxLength={4} value={yymm} onChangeText={setYymm} /></View>
        </View>
        <MonoInput label="Cardholder Name" value={holder} onChangeText={(v) => setHolder(v.toUpperCase())} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><MonoInput label="SC" keyboardType="numeric" maxLength={3} value={sc} onChangeText={setSc} /></View>
          <View style={{ flex: 1 }}><MonoInput label="CVV" keyboardType="numeric" maxLength={4} value={cvv} onChangeText={setCvv} /></View>
          <View style={{ flex: 1 }}><MonoInput label="PVV" keyboardType="numeric" maxLength={4} value={pvv} onChangeText={setPvv} /></View>
        </View>
        <MonoInput label="Discretionary Data" value={disc} onChangeText={setDisc} />
        <ActionButton label="Generate New Luhn PAN & Tracks" onPress={() => rebuild()} />
      </ScreenCard>
      <CopyResultBox label="Track 1 (IATA)" value={track1} />
      <CopyResultBox accent label="Track 2 (ABA)" value={track2} />
      <CopyResultBox label="ISO 8583 DE 35 Format" value={de35} />
    </ScreenScroll>
  );
};

/* ===================== 3. CONVERTERS (HEX / ASCII / XOR / LUHN) ===================== */
export const ConverterScreen = () => {
  const [tab, setTab] = useState<'hex' | 'xor' | 'luhn'>('hex');
  const [hexIn, setHexIn] = useState('4954434C504F5339');
  const [asciiIn, setAsciiIn] = useState('ITCLPOS9');
  const [xorA, setXorA] = useState('0123456789ABCDEF');
  const [xorB, setXorB] = useState('FEDCBA9876543210');
  const [luhnPan, setLuhnPan] = useState('4801773548390223');

  const hexToAscii = (h: string) => {
    const c = cleanHex(h);
    if (!isValidHex(c)) return '';
    let s = '';
    for (let i = 0; i < c.length; i += 2) {
      const code = parseInt(c.slice(i, i + 2), 16);
      s += code >= 32 && code <= 126 ? String.fromCharCode(code) : '.';
    }
    return s;
  };

  const asciiToHex = (s: string) =>
    Array.from(s).map((ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('');

  const xorOut = (() => {
    try {
      return { val: xorHex(xorA, xorB), err: '' };
    } catch (e) {
      return { val: '', err: (e as Error).message };
    }
  })();

  const cleanPan = luhnPan.replace(/\D/g, '');
  const luhnValid = cleanPan.length >= 2 && calcLuhn(cleanPan.slice(0, -1)) === cleanPan.slice(-1);
  const nextDigit = cleanPan.length >= 1 ? calcLuhn(cleanPan) : '';

  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: 'hex', label: 'Hex ↔ ASCII' },
          { id: 'xor', label: 'Hex XOR' },
          { id: 'luhn', label: 'Luhn Check' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'hex' && (
        <ScreenCard>
          <MonoInput
            label="Hex"
            value={hexIn}
            onChangeText={(v) => {
              setHexIn(v.toUpperCase());
              const decoded = hexToAscii(v);
              if (decoded) setAsciiIn(decoded);
            }}
          />
          <MonoInput
            label="ASCII Text"
            autoCapitalize="none"
            value={asciiIn}
            onChangeText={(v) => {
              setAsciiIn(v);
              setHexIn(asciiToHex(v));
            }}
          />
          <CopyResultBox label="Binary" value={cleanHex(hexIn).split('').map((c) => parseInt(c, 16).toString(2).padStart(4, '0')).join(' ')} />
        </ScreenCard>
      )}

      {tab === 'xor' && (
        <ScreenCard>
          <MonoInput label="Hex A" value={xorA} onChangeText={(v) => setXorA(v.toUpperCase())} />
          <MonoInput label="Hex B" value={xorB} onChangeText={(v) => setXorB(v.toUpperCase())} />
          <ErrorBanner message={xorOut.err} />
          {xorOut.val ? <CopyResultBox accent label="A ⊕ B (XOR Result)" value={xorOut.val} /> : null}
        </ScreenCard>
      )}

      {tab === 'luhn' && (
        <ScreenCard>
          <MonoInput label="PAN or Partial PAN" keyboardType="numeric" value={luhnPan} onChangeText={(v) => setLuhnPan(v.replace(/\D/g, ''))} />
          <KeyValueRow k="Length" v={`${cleanPan.length} digits`} />
          <KeyValueRow k="Luhn Status" v={luhnValid ? 'VALID ✓' : 'INVALID ✗'} highlight />
          <KeyValueRow k="Check Digit (if appending)" v={`${nextDigit} → ${cleanPan}${nextDigit}`} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};
