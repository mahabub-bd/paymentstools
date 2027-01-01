'use client';

import { useMemo, useState } from 'react';
import { useToast } from '../contexts/ToastContext';

type InputBase = 'hex' | 'bin' | 'dec' | 'oct';
type BitWidth = 8 | 16 | 32 | 64 | 128;
type BitwiseOp =
  | 'AND'
  | 'OR'
  | 'XOR'
  | 'NAND'
  | 'NOR'
  | 'XNOR'
  | 'NOT'
  | 'NEG'
  | 'SHL'
  | 'SHR'
  | 'SAR'
  | 'ROL'
  | 'ROR'
  | 'BSWAP'
  | 'REV';

interface OpMeta {
  id: BitwiseOp;
  label: string;
  symbol: string;
  kind: 'binary' | 'unary' | 'shift';
  hint: string;
}

const OPERATIONS: OpMeta[] = [
  { id: 'AND', label: 'AND', symbol: 'A & B', kind: 'binary', hint: '1 only when both bits are 1 (bitmasking)' },
  { id: 'OR', label: 'OR', symbol: 'A | B', kind: 'binary', hint: '1 when either bit is 1 (setting flags)' },
  { id: 'XOR', label: 'XOR', symbol: 'A ^ B', kind: 'binary', hint: '1 when bits differ (PIN blocks, keys, LRC)' },
  { id: 'NAND', label: 'NAND', symbol: '~(A & B)', kind: 'binary', hint: 'Inverted AND within selected bit width' },
  { id: 'NOR', label: 'NOR', symbol: '~(A | B)', kind: 'binary', hint: 'Inverted OR within selected bit width' },
  { id: 'XNOR', label: 'XNOR', symbol: '~(A ^ B)', kind: 'binary', hint: '1 when bits are equal (equivalence)' },
  { id: 'NOT', label: 'NOT', symbol: '~A', kind: 'unary', hint: "One's complement (invert all bits)" },
  { id: 'NEG', label: '2s Comp', symbol: '-A', kind: 'unary', hint: "Two's complement (~A + 1 mod 2^N)" },
  { id: 'SHL', label: 'SHL', symbol: 'A << n', kind: 'shift', hint: 'Logical left shift (zero-fill LSB)' },
  { id: 'SHR', label: 'SHR', symbol: 'A >> n', kind: 'shift', hint: 'Logical right shift (zero-fill MSB)' },
  { id: 'SAR', label: 'SAR', symbol: 'A >>> n', kind: 'shift', hint: 'Arithmetic right shift (preserves sign bit)' },
  { id: 'ROL', label: 'ROL', symbol: 'ROL(A, n)', kind: 'shift', hint: 'Circular rotate left within bit width' },
  { id: 'ROR', label: 'ROR', symbol: 'ROR(A, n)', kind: 'shift', hint: 'Circular rotate right within bit width' },
  { id: 'BSWAP', label: 'Byte Swap', symbol: 'BSWAP(A)', kind: 'unary', hint: 'Reverse byte order (Big ↔ Little Endian)' },
  { id: 'REV', label: 'Bit Rev', symbol: 'REV(A)', kind: 'unary', hint: 'Reverse bit order (MSB ↔ LSB)' },
];

interface Preset {
  label: string;
  width: BitWidth;
  op: BitwiseOp;
  base: InputBase;
  a: string;
  b: string;
  shift?: number;
}

const PRESETS: Preset[] = [
  {
    label: 'ISO-0 PIN Block XOR',
    width: 64,
    op: 'XOR',
    base: 'hex',
    a: '041234FFFFFFFFFF',
    b: '0000453201511283',
  },
  {
    label: 'ISO 8583 Bitmap OR',
    width: 64,
    op: 'OR',
    base: 'hex',
    a: '723000010A408000',
    b: '0000000002000000',
  },
  {
    label: 'DES Parity Mask',
    width: 64,
    op: 'AND',
    base: 'hex',
    a: '0123456789ABCDEF',
    b: 'FEFEFEFEFEFEFEFE',
  },
  {
    label: 'EMV AIP / Flag Mask',
    width: 16,
    op: 'AND',
    base: 'hex',
    a: '5C00',
    b: '4000',
  },
  {
    label: '32-bit Endian Swap',
    width: 32,
    op: 'BSWAP',
    base: 'hex',
    a: 'DEADBEEF',
    b: '00FF00FF',
  },
  {
    label: '8-bit Rotate Left',
    width: 8,
    op: 'ROL',
    base: 'bin',
    a: '10110010',
    b: '00001111',
    shift: 2,
  },
];

const BIT_WIDTHS: BitWidth[] = [8, 16, 32, 64, 128];

const BASE_META: Record<InputBase, { label: string; prefix: string; placeholder: string; pattern: RegExp }> = {
  hex: { label: 'HEX', prefix: '0x', placeholder: 'e.g. 041234FF', pattern: /^[0-9a-fA-F]+$/ },
  bin: { label: 'BIN', prefix: '0b', placeholder: 'e.g. 10110010', pattern: /^[01]+$/ },
  dec: { label: 'DEC', prefix: '', placeholder: 'e.g. 255 or -1', pattern: /^-?[0-9]+$/ },
  oct: { label: 'OCT', prefix: '0o', placeholder: 'e.g. 377', pattern: /^[0-7]+$/ },
};

function maskForWidth(width: BitWidth): bigint {
  return (1n << BigInt(width)) - 1n;
}

function parseOperand(raw: string, base: InputBase, width: BitWidth): { value: bigint; error?: string } {
  const cleaned = raw.replace(/[\s_,]/g, '').trim();
  if (!cleaned) return { value: 0n };

  const mask = maskForWidth(width);
  let negative = false;
  let body = cleaned;
  let effectiveBase = base;

  if (body.startsWith('-')) {
    negative = true;
    body = body.slice(1);
  } else if (body.startsWith('+')) {
    body = body.slice(1);
  }

  if (body.startsWith('0x') || body.startsWith('0X')) {
    effectiveBase = 'hex';
    body = body.slice(2);
  } else if (body.startsWith('0b') || body.startsWith('0B')) {
    effectiveBase = 'bin';
    body = body.slice(2);
  } else if (body.startsWith('0o') || body.startsWith('0O')) {
    effectiveBase = 'oct';
    body = body.slice(2);
  }

  if (!body) return { value: 0n };

  const checkPattern =
    effectiveBase === 'hex'
      ? /^[0-9a-fA-F]+$/
      : effectiveBase === 'bin'
        ? /^[01]+$/
        : effectiveBase === 'oct'
          ? /^[0-7]+$/
          : /^[0-9]+$/;

  if (!checkPattern.test(body)) {
    return { value: 0n, error: `Invalid ${effectiveBase.toUpperCase()} digit(s)` };
  }

  let parsed = 0n;
  try {
    if (effectiveBase === 'hex') parsed = BigInt(`0x${body}`);
    else if (effectiveBase === 'bin') parsed = BigInt(`0b${body}`);
    else if (effectiveBase === 'oct') parsed = BigInt(`0o${body}`);
    else parsed = BigInt(body);
  } catch {
    return { value: 0n, error: 'Unable to parse number' };
  }

  if (negative) {
    parsed = (-parsed) & mask;
  } else {
    parsed = parsed & mask;
  }

  return { value: parsed };
}

function formatInBase(val: bigint, base: InputBase, width: BitWidth, grouped = false): string {
  const mask = maskForWidth(width);
  const v = val & mask;
  if (base === 'hex') {
    const hexChars = width / 4;
    const raw = v.toString(16).toUpperCase().padStart(hexChars, '0');
    if (!grouped) return raw;
    return raw.match(/.{1,2}/g)?.join(' ') ?? raw;
  }
  if (base === 'bin') {
    const raw = v.toString(2).padStart(width, '0');
    if (!grouped) return raw;
    return raw.match(/.{1,4}/g)?.join(' ') ?? raw;
  }
  if (base === 'oct') {
    return v.toString(8);
  }
  return v.toString(10);
}

function toSignedDecimal(val: bigint, width: BitWidth): bigint {
  const mask = maskForWidth(width);
  const v = val & mask;
  const signBit = 1n << BigInt(width - 1);
  if ((v & signBit) !== 0n) {
    return v - (1n << BigInt(width));
  }
  return v;
}

function popcount(val: bigint): number {
  let v = val;
  let count = 0;
  while (v > 0n) {
    v &= v - 1n;
    count += 1;
  }
  return count;
}

function countLeadingZeros(val: bigint, width: BitWidth): number {
  const bin = (val & maskForWidth(width)).toString(2).padStart(width, '0');
  const firstOne = bin.indexOf('1');
  return firstOne === -1 ? width : firstOne;
}

function countTrailingZeros(val: bigint, width: BitWidth): number {
  const v = val & maskForWidth(width);
  if (v === 0n) return width;
  let count = 0;
  let cur = v;
  while ((cur & 1n) === 0n && count < width) {
    cur >>= 1n;
    count += 1;
  }
  return count;
}

function computeBitwise(a: bigint, b: bigint, op: BitwiseOp, width: BitWidth, shiftAmount: number): bigint {
  const mask = maskForWidth(width);
  const A = a & mask;
  const B = b & mask;
  const wBig = BigInt(width);
  const s = BigInt(Math.max(0, shiftAmount));
  const rot = width > 0 ? s % wBig : 0n;

  switch (op) {
    case 'AND':
      return (A & B) & mask;
    case 'OR':
      return (A | B) & mask;
    case 'XOR':
      return (A ^ B) & mask;
    case 'NAND':
      return ~(A & B) & mask;
    case 'NOR':
      return ~(A | B) & mask;
    case 'XNOR':
      return ~(A ^ B) & mask;
    case 'NOT':
      return ~A & mask;
    case 'NEG':
      return ((~A + 1n) & mask);
    case 'SHL':
      return s >= wBig ? 0n : (A << s) & mask;
    case 'SHR':
      return s >= wBig ? 0n : (A >> s) & mask;
    case 'SAR': {
      const signBit = 1n << BigInt(width - 1);
      const isNeg = (A & signBit) !== 0n;
      if (s >= wBig) return isNeg ? mask : 0n;
      const shifted = A >> s;
      if (!isNeg) return shifted & mask;
      const fillMask = mask ^ ((1n << (wBig - s)) - 1n);
      return (shifted | fillMask) & mask;
    }
    case 'ROL':
      if (rot === 0n) return A;
      return ((A << rot) | (A >> (wBig - rot))) & mask;
    case 'ROR':
      if (rot === 0n) return A;
      return ((A >> rot) | (A << (wBig - rot))) & mask;
    case 'BSWAP': {
      const byteCount = width / 8;
      let out = 0n;
      for (let i = 0; i < byteCount; i++) {
        const byte = (A >> BigInt(i * 8)) & 0xffn;
        out = (out << 8n) | byte;
      }
      return out & mask;
    }
    case 'REV': {
      let out = 0n;
      for (let i = 0; i < width; i++) {
        const bit = (A >> BigInt(i)) & 1n;
        out = (out << 1n) | bit;
      }
      return out & mask;
    }
  }
}

const BitwiseCalculator = ({ className = '' }: { className?: string }) => {
  const toast = useToast();
  const [width, setWidth] = useState<BitWidth>(64);
  const [op, setOp] = useState<BitwiseOp>('XOR');
  const [baseA, setBaseA] = useState<InputBase>('hex');
  const [baseB, setBaseB] = useState<InputBase>('hex');
  const [rawA, setRawA] = useState('041234FFFFFFFFFF');
  const [rawB, setRawB] = useState('0000453201511283');
  const [shiftAmount, setShiftAmount] = useState<number>(1);
  const [bitGridTarget, setBitGridTarget] = useState<'A' | 'B' | 'RESULT'>('A');
  const [emvIndexing, setEmvIndexing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const opMeta = OPERATIONS.find((item) => item.id === op) || OPERATIONS[0];

  const parsedA = useMemo(() => parseOperand(rawA, baseA, width), [rawA, baseA, width]);
  const parsedB = useMemo(() => parseOperand(rawB, baseB, width), [rawB, baseB, width]);

  const result = useMemo(
    () => computeBitwise(parsedA.value, parsedB.value, op, width, shiftAmount),
    [parsedA.value, parsedB.value, op, width, shiftAmount]
  );

  const resultHexCompact = useMemo(() => formatInBase(result, 'hex', width, false), [result, width]);
  const resultHexGrouped = useMemo(() => formatInBase(result, 'hex', width, true), [result, width]);
  const resultBinGrouped = useMemo(() => formatInBase(result, 'bin', width, true), [result, width]);
  const resultBinCompact = useMemo(() => formatInBase(result, 'bin', width, false), [result, width]);
  const resultUnsignedDec = useMemo(() => formatInBase(result, 'dec', width, false), [result, width]);
  const resultSignedDec = useMemo(() => toSignedDecimal(result, width).toString(10), [result, width]);
  const resultOct = useMemo(() => formatInBase(result, 'oct', width, false), [result, width]);

  const onesCount = useMemo(() => popcount(result), [result]);
  const hammingDist = useMemo(() => popcount(parsedA.value ^ parsedB.value), [parsedA.value, parsedB.value]);
  const leadingZeros = useMemo(() => countLeadingZeros(result, width), [result, width]);
  const trailingZeros = useMemo(() => countTrailingZeros(result, width), [result, width]);

  const handleCopy = async (key: string, label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`${label} copied`, text.length > 44 ? `${text.slice(0, 44)}…` : text);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      toast.error('Copy failed', 'Unable to access clipboard');
    }
  };

  const handleChangeBase = (which: 'A' | 'B', nextBase: InputBase) => {
    if (which === 'A') {
      if (!parsedA.error) {
        setRawA(formatInBase(parsedA.value, nextBase, width, false));
      }
      setBaseA(nextBase);
    } else {
      if (!parsedB.error) {
        setRawB(formatInBase(parsedB.value, nextBase, width, false));
      }
      setBaseB(nextBase);
    }
  };

  const handleWidthChange = (nextWidth: BitWidth) => {
    const mask = maskForWidth(nextWidth);
    const nextA = parsedA.value & mask;
    const nextB = parsedB.value & mask;
    setWidth(nextWidth);
    if (!parsedA.error) setRawA(formatInBase(nextA, baseA, nextWidth, false));
    if (!parsedB.error) setRawB(formatInBase(nextB, baseB, nextWidth, false));
    if (shiftAmount > nextWidth) setShiftAmount(nextWidth);
  };

  const handleSwapAB = () => {
    setRawA(rawB);
    setRawB(rawA);
    setBaseA(baseB);
    setBaseB(baseA);
  };

  const handleUseResultAsA = () => {
    setRawA(formatInBase(result, baseA, width, false));
    toast.info('Result moved to Operand A');
  };

  const handleApplyPreset = (preset: Preset) => {
    setWidth(preset.width);
    setOp(preset.op);
    setBaseA(preset.base);
    setBaseB(preset.base);
    setRawA(preset.a);
    setRawB(preset.b);
    if (preset.shift !== undefined) setShiftAmount(preset.shift);
  };

  const handleToggleBit = (bitIndexFromLsb: number) => {
    if (bitGridTarget === 'RESULT') return;
    const bitMask = 1n << BigInt(bitIndexFromLsb);
    if (bitGridTarget === 'A') {
      const next = (parsedA.value ^ bitMask) & maskForWidth(width);
      setRawA(formatInBase(next, baseA, width, false));
    } else {
      const next = (parsedB.value ^ bitMask) & maskForWidth(width);
      setRawB(formatInBase(next, baseB, width, false));
    }
  };

  const gridValue =
    bitGridTarget === 'A' ? parsedA.value : bitGridTarget === 'B' ? parsedB.value : result;
  const gridBytes = width / 8;

  return (
    <div
      className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 space-y-5 ${className}`}
    >
      {/* Header + Presets */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Bitwise Calculator
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-0.5">
            Arbitrary-width AND, OR, XOR, NOT, Two&apos;s Complement, Shifts, Rotates, Endian Swap &amp; interactive click-to-toggle bit inspector (8–128 bit).
          </p>
        </div>

        {/* Bit Width Selector */}
        <div className="flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {BIT_WIDTHS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => handleWidthChange(w)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
                width === w
                  ? 'bg-slate-900 text-white shadow-2xs dark:bg-white dark:text-zinc-950'
                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {w}b
            </button>
          ))}
        </div>
      </div>

      {/* Quick Payment & Engineering Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mr-1">
          Presets:
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => handleApplyPreset(p)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Operation Selector */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">Operation</span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{opMeta.symbol}</span> — {opMeta.hint}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {OPERATIONS.map((item) => {
            const active = op === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOp(item.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs dark:border-blue-500 dark:bg-blue-500'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Operand Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Operand A */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="bitwise-operand-a" className="text-xs font-bold text-slate-900 dark:text-white">
              Operand A
            </label>
            <div className="flex items-center gap-1">
              {(['hex', 'bin', 'dec', 'oct'] as InputBase[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleChangeBase('A', b)}
                  className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase transition-colors ${
                    baseA === b
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-950 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <input
            id="bitwise-operand-a"
            type="text"
            value={rawA}
            onChange={(e) => setRawA(e.target.value)}
            placeholder={BASE_META[baseA].placeholder}
            spellCheck={false}
            className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-semibold text-slate-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />

          {parsedA.error ? (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{parsedA.error}</p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              <span className="truncate">HEX: 0x{formatInBase(parsedA.value, 'hex', width, false)}</span>
              <span>DEC: {formatInBase(parsedA.value, 'dec', width, false)}</span>
            </div>
          )}
        </div>

        {/* Operand B or Shift Controls */}
        {opMeta.kind === 'binary' ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="bitwise-operand-b" className="text-xs font-bold text-slate-900 dark:text-white">
                Operand B
              </label>
              <div className="flex items-center gap-1">
                {(['hex', 'bin', 'dec', 'oct'] as InputBase[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => handleChangeBase('B', b)}
                    className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase transition-colors ${
                      baseB === b
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-950 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <input
              id="bitwise-operand-b"
              type="text"
              value={rawB}
              onChange={(e) => setRawB(e.target.value)}
              placeholder={BASE_META[baseB].placeholder}
              spellCheck={false}
              className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-semibold text-slate-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />

            {parsedB.error ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{parsedB.error}</p>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                <span className="truncate">HEX: 0x{formatInBase(parsedB.value, 'hex', width, false)}</span>
                <span>DEC: {formatInBase(parsedB.value, 'dec', width, false)}</span>
              </div>
            )}
          </div>
        ) : opMeta.kind === 'shift' ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="bitwise-shift-n" className="text-xs font-bold text-slate-900 dark:text-white">
                Shift / Rotate Count (n)
              </label>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {shiftAmount} bit{shiftAmount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="bitwise-shift-n"
                type="range"
                min={0}
                max={width}
                value={shiftAmount}
                onChange={(e) => setShiftAmount(Number(e.target.value))}
                className="flex-1 accent-blue-600"
              />
              <input
                type="number"
                min={0}
                max={width}
                value={shiftAmount}
                onChange={(e) => setShiftAmount(Math.max(0, Math.min(width, Number(e.target.value) || 0)))}
                className="w-20 h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-sm font-bold text-center dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 4, 8, 16, 32]
                .filter((n) => n <= width)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setShiftAmount(n)}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                      shiftAmount === n
                        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                    }`}
                  >
                    {n}b
                  </button>
                ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 p-4 dark:border-zinc-800 dark:bg-zinc-900/30 flex flex-col justify-center space-y-1.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Unary Operation: <span className="font-mono text-blue-600 dark:text-blue-400">{opMeta.symbol}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              {opMeta.hint}. Applied directly to <strong>Operand A</strong> masked to {width} bits ({width / 8} bytes).
            </p>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {opMeta.kind === 'binary' && (
          <button
            type="button"
            onClick={handleSwapAB}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            ⇄ Swap A ↔ B
          </button>
        )}
        <button
          type="button"
          onClick={handleUseResultAsA}
          className="h-8.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
        >
          ↑ Use Result as A
        </button>
        <button
          type="button"
          onClick={() => {
            setRawA('0');
            setRawB('0');
            setShiftAmount(1);
          }}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          Reset to 0
        </button>
      </div>

      {/* Multi-Base Results */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/15 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Result ({opMeta.symbol})
            </span>
            <span className="rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-800 dark:bg-zinc-900 dark:border-emerald-900/60 dark:text-emerald-300">
              {width}-bit · {width / 8} byte{width / 8 === 1 ? '' : 's'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
            <span>
              1-bits: <strong className="text-slate-900 dark:text-white">{onesCount}</strong>
            </span>
            <span>·</span>
            <span>
              Parity: <strong className="text-slate-900 dark:text-white">{onesCount % 2 === 0 ? 'Even' : 'Odd'}</strong>
            </span>
            {opMeta.kind === 'binary' && (
              <>
                <span>·</span>
                <span>
                  Hamming: <strong className="text-slate-900 dark:text-white">{hammingDist}</strong>
                </span>
              </>
            )}
            <span>·</span>
            <span>
              CLZ/CTZ:{' '}
              <strong className="text-slate-900 dark:text-white">
                {leadingZeros}/{trailingZeros}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* HEX */}
          <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hexadecimal</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy('hex-compact', 'Hex', resultHexCompact)}
                  className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'hex-compact' ? 'Copied ✓' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('hex-bytes', 'Spaced Hex', resultHexGrouped)}
                  className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'hex-bytes' ? 'Copied ✓' : 'Spaced'}
                </button>
              </div>
            </div>
            <div className="font-mono text-sm sm:text-base font-extrabold text-slate-950 dark:text-white break-all">
              0x{resultHexCompact}
            </div>
            <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
              {resultHexGrouped}
            </div>
          </div>

          {/* DECIMAL */}
          <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Decimal</span>
              <button
                type="button"
                onClick={() => handleCopy('dec', 'Unsigned Decimal', resultUnsignedDec)}
                className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {copiedKey === 'dec' ? 'Copied ✓' : 'Copy'}
              </button>
            </div>
            <div className="font-mono text-sm sm:text-base font-extrabold text-slate-950 dark:text-white break-all">
              {resultUnsignedDec}
            </div>
            {resultSignedDec !== resultUnsignedDec && (
              <div className="mt-1 font-mono text-[11px] text-amber-700 dark:text-amber-400 break-all">
                Signed (2&apos;s comp): {resultSignedDec}
              </div>
            )}
          </div>

          {/* BINARY */}
          <div className="md:col-span-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Binary (Grouped by Nibble)</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy('bin-compact', 'Binary', resultBinCompact)}
                  className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'bin-compact' ? 'Copied ✓' : 'Copy Raw'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('oct', 'Octal', resultOct)}
                  className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'oct' ? 'Octal ✓' : `OCT: ${resultOct.length > 14 ? `${resultOct.slice(0, 14)}…` : resultOct}`}
                </button>
              </div>
            </div>
            <div className="font-mono text-xs sm:text-[13px] font-bold leading-relaxed text-slate-900 dark:text-zinc-100 break-all">
              {resultBinGrouped}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Click-to-Toggle Bit Grid */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Interactive Bit Grid {bitGridTarget !== 'RESULT' ? '(Click any bit to toggle)' : '(Read-only Result)'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Grouped by byte (MSB on left). Toggle EMV mode to view 1-based Byte &amp; Bit numbering (B1..B{gridBytes}, b8..b1).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
              {(['A', ...(opMeta.kind === 'binary' ? (['B'] as const) : []), 'RESULT'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBitGridTarget(t)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    bitGridTarget === t
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {t === 'RESULT' ? 'Result' : `Operand ${t}`}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={emvIndexing}
                onChange={(e) => setEmvIndexing(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300"
              />
              EMV Byte/Bit
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {Array.from({ length: gridBytes }).map((_, byteIdxFromMsb) => {
            const byteShift = (gridBytes - 1 - byteIdxFromMsb) * 8;
            const byteVal = Number((gridValue >> BigInt(byteShift)) & 0xffn);
            const byteHex = byteVal.toString(16).toUpperCase().padStart(2, '0');
            return (
              <div
                key={byteIdxFromMsb}
                className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-center justify-between text-[10.5px] font-mono mb-2">
                  <span className="font-bold text-slate-500 dark:text-zinc-400">
                    {emvIndexing ? `Byte ${byteIdxFromMsb + 1}` : `Bits ${byteShift + 7}..${byteShift}`}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-800 dark:bg-zinc-800 dark:text-zinc-200">
                    0x{byteHex}
                  </span>
                </div>

                <div className="grid grid-cols-8 gap-1">
                  {Array.from({ length: 8 }).map((__, bitOffsetFromMsb) => {
                    const bitPosFromLsb = byteShift + (7 - bitOffsetFromMsb);
                    const isSet = ((gridValue >> BigInt(bitPosFromLsb)) & 1n) === 1n;
                    const bitLabel = emvIndexing ? `b${8 - bitOffsetFromMsb}` : `${bitPosFromLsb}`;
                    const interactive = bitGridTarget !== 'RESULT';
                    return (
                      <button
                        key={bitPosFromLsb}
                        type="button"
                        disabled={!interactive}
                        onClick={() => handleToggleBit(bitPosFromLsb)}
                        title={
                          emvIndexing
                            ? `Byte ${byteIdxFromMsb + 1} Bit ${8 - bitOffsetFromMsb} (bit ${bitPosFromLsb})`
                            : `Bit ${bitPosFromLsb} (2^${bitPosFromLsb})`
                        }
                        className={`flex flex-col items-center justify-center rounded-md py-1 font-mono transition-all ${
                          isSet
                            ? bitGridTarget === 'RESULT'
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-blue-600 text-white shadow-2xs hover:bg-blue-700'
                            : 'bg-slate-100 text-slate-500 dark:bg-zinc-900 dark:text-zinc-500' +
                              (interactive ? ' hover:bg-slate-200 dark:hover:bg-zinc-800' : '')
                        } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        <span className="text-xs font-extrabold leading-none">{isSet ? '1' : '0'}</span>
                        <span
                          className={`mt-0.5 text-[8.5px] leading-none ${
                            isSet ? 'text-white/80' : 'text-slate-400 dark:text-zinc-600'
                          }`}
                        >
                          {bitLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Aligned Bitwise Trace (for binary operations) */}
      {opMeta.kind === 'binary' && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950 overflow-x-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2">
            Aligned Binary Trace
          </div>
          <div className="font-mono text-xs space-y-1 min-w-max">
            <div className="flex items-center gap-3">
              <span className="w-12 font-bold text-slate-500">A</span>
              <span className="text-slate-800 dark:text-zinc-200">{formatInBase(parsedA.value, 'bin', width, true)}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-12 font-bold text-blue-600 dark:text-blue-400">{op} B</span>
              <span className="text-slate-800 dark:text-zinc-200">{formatInBase(parsedB.value, 'bin', width, true)}</span>
            </div>
            <div className="border-t border-slate-200 dark:border-zinc-800 pt-1 flex items-center gap-3">
              <span className="w-12 font-bold text-emerald-600 dark:text-emerald-400">= RES</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-300">{resultBinGrouped}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BitwiseCalculator;
