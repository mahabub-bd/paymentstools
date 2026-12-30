import {
  ISO8583_FIELD_DEFINITIONS,
  parseISO8583,
  type ParseResult,
} from './iso8583VersionParser';

export type FieldDiffStatus = 'MATCH' | 'DIFF' | 'ONLY_A' | 'ONLY_B';

export interface IsoFieldDiffRow {
  field: number;
  name: string;
  status: FieldDiffStatus;
  valueA?: string;
  valueB?: string;
  rawA?: string;
  rawB?: string;
}

export interface IsoComparisonResult {
  parseA: ParseResult;
  parseB: ParseResult;
  mtiMatch: boolean;
  mtiA: string;
  mtiB: string;
  bitmapA: string;
  bitmapB: string;
  rows: IsoFieldDiffRow[];
  summary: {
    total: number;
    matched: number;
    different: number;
    onlyA: number;
    onlyB: number;
  };
}

export const SAMPLE_ISO_REQ =
  '01007224000000C00000164111111111111111000000000000012500123100150000012305101012345678901234567890123456789012345678';

export const SAMPLE_ISO_RES =
  '01107224000002C0000016411111111111111100000000000001250012310015000001230510001012345678901234567890123456789012345678';

export function compareIso8583Messages(
  messageA: string,
  messageB: string,
  options?: {
    hasLengthPrefix?: boolean;
    hasTPDU?: boolean;
    isAscii?: boolean;
  }
): IsoComparisonResult {
  const cleanA = messageA.trim();
  const cleanB = messageB.trim();
  if (!cleanA || !cleanB) {
    throw new Error('Provide both Message A and Message B to compare');
  }

  const parseOpts = {
    hasLengthPrefix: options?.hasLengthPrefix ?? false,
    hasTPDU: options?.hasTPDU ?? false,
    isAscii: options?.isAscii,
  };

  const parseA = parseISO8583(cleanA, parseOpts);
  const parseB = parseISO8583(cleanB, parseOpts);

  const mapA = new Map<number, typeof parseA.fields[number]>();
  for (const field of Object.values(parseA.fields)) {
    if (field?.isPresent) {
      mapA.set(field.number, field);
    }
  }
  const mapB = new Map<number, typeof parseB.fields[number]>();
  for (const field of Object.values(parseB.fields)) {
    if (field?.isPresent) {
      mapB.set(field.number, field);
    }
  }

  const allFieldNums = Array.from(new Set([...mapA.keys(), ...mapB.keys()])).sort((a, b) => a - b);

  let matched = 0;
  let different = 0;
  let onlyA = 0;
  let onlyB = 0;

  const rows: IsoFieldDiffRow[] = allFieldNums.map((num) => {
    const fA = mapA.get(num);
    const fB = mapB.get(num);
    const defName = fA?.name || fB?.name || ISO8583_FIELD_DEFINITIONS[num]?.name || `Field ${num}`;

    if (fA && fB) {
      const valA = fA.dataValue ?? fA.displayValue ?? fA.rawValue;
      const valB = fB.dataValue ?? fB.displayValue ?? fB.rawValue;
      const same = valA === valB;
      if (same) matched++;
      else different++;
      return {
        field: num,
        name: defName,
        status: same ? 'MATCH' : 'DIFF',
        valueA: valA,
        valueB: valB,
        rawA: fA.rawValue,
        rawB: fB.rawValue,
      };
    }

    if (fA && !fB) {
      onlyA++;
      return {
        field: num,
        name: defName,
        status: 'ONLY_A',
        valueA: fA.dataValue ?? fA.displayValue ?? fA.rawValue,
        rawA: fA.rawValue,
      };
    }

    onlyB++;
    return {
      field: num,
      name: defName,
      status: 'ONLY_B',
      valueB: fB ? (fB.dataValue ?? fB.displayValue ?? fB.rawValue) : '',
      rawB: fB?.rawValue,
    };
  });

  const mtiA = parseA.mti || '—';
  const mtiB = parseB.mti || '—';

  return {
    parseA,
    parseB,
    mtiMatch: mtiA === mtiB,
    mtiA,
    mtiB,
    bitmapA: parseA.primaryBitmap + (parseA.secondaryBitmap || ''),
    bitmapB: parseB.primaryBitmap + (parseB.secondaryBitmap || ''),
    rows,
    summary: {
      total: rows.length,
      matched,
      different,
      onlyA,
      onlyB,
    },
  };
}
