import React from 'react';
import {
  DesAesScreen,
  DukptScreen,
  KeyCeremonyScreen,
  Tr31Screen,
} from './tools/CryptoHsmTools';
import {
  AipScreen,
  ApduParserScreen,
  CavvDecoderScreen,
  CvmResultsScreen,
  CvrScreen,
  EmvCryptogramScreen,
  EmvExtendedScreen,
  EmvQrScreen,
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
  PinBlockScreen,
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
  CardGeneratorScreen,
  ConverterScreen,
  TrackGeneratorScreen,
} from './tools/UtilityTools';

export const TOOL_SCREEN_MAP: Record<string, React.ComponentType> = {
  // ISO 8583 (10)
  bitmap: IsoBitmapScreen,
  parser: IsoParserScreen,
  isobuilder: IsoBuilderScreen,
  mtireference: MtiReferenceScreen,
  isoresponse: IsoResponseScreen,
  posentry: PosEntryModeScreen,
  poscondition: PosConditionScreen,
  ndcparser: NdcParserScreen,
  maccalculator: IsoMacScreen,
  thaleshsm: ThalesHsmScreen,

  // EMV (17)
  tlv: EmvTlvParserScreen,
  apduparser: ApduParserScreen,
  tlvbuilder: EmvTlvBuilderScreen,
  tlvcomparator: EmvTlvComparatorScreen,
  emvtags: EmvTagsRefScreen,
  emvrid: EmvRidScreen,
  emvcryptogram: EmvCryptogramScreen,
  cavv: CavvDecoderScreen,
  tvr: TvrScreen,
  cvmresults: CvmResultsScreen,
  aip: AipScreen,
  iad: IadScreen,
  cvr: CvrScreen,
  terminalcaps: TerminalCapsScreen,
  tsi: TsiScreen,
  emvdecoders: EmvExtendedScreen,
  emvqr: EmvQrScreen,

  // Crypto & HSM (4)
  keyceremony: KeyCeremonyScreen,
  desaes: DesAesScreen,
  dukpt: DukptScreen,
  tr31: Tr31Screen,

  // PIN Tools (5)
  pinblock: PinBlockScreen,
  pinfromblock: PinFromBlockScreen,
  visapvv: VisaPvvScreen,
  ibm3624: Ibm3624Screen,
  cvvcalc: CvvCalcScreen,

  // Reference (7)
  servicecode: ServiceCodeScreen,
  mcclist: MccListScreen,
  aidlist: AidListScreen,
  iso4217: CurrencyCountryScreen,
  paymentkeys: PaymentKeysScreen,
  emvtestkeys: EmvTestKeysScreen,
  knowledgebase: KnowledgeBaseScreen,

  // Utilities (3)
  trackgen: TrackGeneratorScreen,
  cardgen: CardGeneratorScreen,
  converter: ConverterScreen,
};
