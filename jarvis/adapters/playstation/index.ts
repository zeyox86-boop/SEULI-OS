/**
 * Module PlayStation - Export principal
 */

export { PS4Adapter, ps4Adapter } from './ps4-adapter';
export { PS5Adapter, ps5Adapter } from './ps5-adapter';
export { 
  detectPlayStationByMAC,
  parseSSDPResponse,
  parseMDNSResponse,
  identifyPlayStationType,
} from './playstation-discovery';
export { 
  getOfficialCapabilities,
  isCapabilityAvailable,
  getAvailableCapabilitiesList,
  getKnownLimitations,
  OFFICIAL_SONY_APIS,
} from './playstation-capabilities';
export {
  initiatePairing,
  confirmPairing,
  testConnection,
  sendWakeOnLan,
  disconnect,
} from './playstation-pairing';
export type {
  PlayStationInfo,
  PlayStationType,
  PlayStationState,
  PlayStationCapabilities,
  PlayStationPairingInfo,
  PlayStationConnection,
} from './playstation-types';
export {
  PLAYSTATION_MANUFACTURERS,
  PLAYSTATION_MAC_PREFIXES,
  DEFAULT_PLAYSTATION_CAPABILITIES,
} from './playstation-types';
