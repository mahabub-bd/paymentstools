import React from 'react';
import {
  BatchGeneratorScreen,
  De55InspectorScreen,
  EnhancedDukptScreen,
  EnhancedEmvQrScreen,
  EnhancedPinBlockScreen,
  EnhancedTr31Screen,
  IsoComparatorScreen,
  PanBinInspectorScreen,
  SavedProfilesScreen,
} from './tools/AdvancedNewTools';
import {
  DesAesScreen,
  KeyCeremonyScreen,
} from './tools/CryptoHsmTools';
import {
  AipScreen,
  ApduParserScreen,
  CavvDecoderScreen,
  CvmResultsScreen,
  CvrScreen,
  EmvCryptogramScreen,
  EmvExtendedScreen,
  EmvRidScreen,
  EmvTagsRefScreen,
  EmvTlvBuilderScreen,
  EmvTlvComparatorScreen,
  EmvTlvParserScreen,
  IadScreen,
  TerminalCapsScreen,
  TsiScreen,
  TvrScreen,
} from './tools/EmvTools';
import {
  IsoBitmapScreen,
  IsoBuilderScreen,
  IsoMacScreen,
  IsoParserScreen,
  IsoResponseScreen,
  MtiReferenceScreen,
  NdcParserScreen,
  PosConditionScreen,
  PosEntryModeScreen,
  ThalesHsmScreen,
} from './tools/Iso8583Tools';
import {
  CvvCalcScreen,
  Ibm3624Screen,
  PinFromBlockScreen,
  VisaPvvScreen,
} from './tools/PinTools';
import {
  AidListScreen,
  CurrencyCountryScreen,
  EmvTestKeysScreen,
  KnowledgeBaseScreen,
  MccListScreen,
  PaymentKeysScreen,
  ServiceCodeScreen,
} from './tools/ReferenceTools';
import {
  EmvKeyScriptScreen,
  ThreeDsInspectorScreen,
} from './tools/ThreeDsAndEmvScriptTools';
import {
  BitwiseCalculatorScreen,
  CavvV7CalculatorScreen,
  DcvvCalculatorScreen,
  SpaAavCalculatorScreen,
} from './tools/NewPaymentCalculators';
import {
  CardGeneratorScreen,
  ConverterScreen,
  TrackGeneratorScreen,
} from './tools/UtilityTools';

export const TOOL_SCREEN_MAP: Record<string, React.ComponentType> = {
  // ISO 8583 (11)
  bitmap: IsoBitmapScreen,
  parser: IsoParserScreen,
  isocomparator: IsoComparatorScreen,
  isobuilder: IsoBuilderScreen,
  mtireference: MtiReferenceScreen,
  isoresponse: IsoResponseScreen,
  posentry: PosEntryModeScreen,
  poscondition: PosConditionScreen,
  ndcparser: NdcParserScreen,
  maccalculator: IsoMacScreen,
  thaleshsm: ThalesHsmScreen,

  // EMV (18)
  de55inspector: De55InspectorScreen,
  tlv: EmvTlvParserScreen,
  apduparser: ApduParserScreen,
  tlvbuilder: EmvTlvBuilderScreen,
  tlvcomparator: EmvTlvComparatorScreen,
  emvtags: EmvTagsRefScreen,
  emvrid: EmvRidScreen,
  emvcryptogram: EmvCryptogramScreen,
  emvkeyscript: EmvKeyScriptScreen,
  threeds2: ThreeDsInspectorScreen,
  cavv: CavvDecoderScreen,
  cavvcalc: CavvV7CalculatorScreen,
  spaaav: SpaAavCalculatorScreen,
  tvr: TvrScreen,
  cvmresults: CvmResultsScreen,
  aip: AipScreen,
  iad: IadScreen,
  cvr: CvrScreen,
  terminalcaps: TerminalCapsScreen,
  tsi: TsiScreen,
  emvdecoders: EmvExtendedScreen,
  emvqr: EnhancedEmvQrScreen,

  // Crypto & HSM (4)
  keyceremony: KeyCeremonyScreen,
  desaes: DesAesScreen,
  dukpt: EnhancedDukptScreen,
  tr31: EnhancedTr31Screen,

  // PIN Tools (5)
  pinblock: EnhancedPinBlockScreen,
  pinfromblock: PinFromBlockScreen,
  visapvv: VisaPvvScreen,
  ibm3624: Ibm3624Screen,
  cvvcalc: CvvCalcScreen,
  dcvvcalc: DcvvCalculatorScreen,

  // Reference (7)
  servicecode: ServiceCodeScreen,
  mcclist: MccListScreen,
  aidlist: AidListScreen,
  iso4217: CurrencyCountryScreen,
  paymentkeys: PaymentKeysScreen,
  emvtestkeys: EmvTestKeysScreen,
  knowledgebase: KnowledgeBaseScreen,

  // Utilities (6)
  panbin: PanBinInspectorScreen,
  trackgen: TrackGeneratorScreen,
  cardgen: CardGeneratorScreen,
  batchgen: BatchGeneratorScreen,
  profiles: SavedProfilesScreen,
  converter: ConverterScreen,
  bitwise: BitwiseCalculatorScreen,
};
