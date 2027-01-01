/**
 * Types pour les adaptateurs PlayStation
 */

export type PlayStationType = 'ps4' | 'ps5';

export interface PlayStationInfo {
  type: PlayStationType;
  ip: string;
  hostname: string;
  mac?: string;
  model?: string;
  firmware?: string;
  lastSeen: string;
}

export type PlayStationState = 
  | 'offline'
  | 'online'
  | 'standby'
  | 'playing'
  | 'discovering'
  | 'pairing'
  | 'paired'
  | 'connected'
  | 'error';

export interface PlayStationCapabilities {
  remoteControl: boolean;
  screenMirroring: boolean;
  gameStreaming: boolean;
  mediaControl: boolean;
  powerControl: boolean;
  notifications: boolean;
}

export interface PlayStationPairingInfo {
  type: PlayStationType;
  devicePin?: string;
  appPin?: string;
  pairingCode?: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'expired';
  expiresAt?: string;
}

export interface PlayStationConnection {
  type: PlayStationType;
  ip: string;
  state: PlayStationState;
  capabilities: PlayStationCapabilities;
  lastError?: string;
  pairedAt?: string;
  connectedAt?: string;
}

export const DEFAULT_PLAYSTATION_CAPABILITIES: Record<PlayStationType, PlayStationCapabilities> = {
  ps4: {
    remoteControl: false,
    screenMirroring: false,
    gameStreaming: false,
    mediaControl: false,
    powerControl: true,  // Wake-on-LAN
    notifications: false,
  },
  ps5: {
    remoteControl: false,
    screenMirroring: false,
    gameStreaming: false,
    mediaControl: false,
    powerControl: true,  // Wake-on-LAN
    notifications: false,
  },
};

export const PLAYSTATION_MANUFACTURERS = [
  'Sony Interactive Entertainment',
  'Sony Computer Entertainment',
  'Sony',
];

export const PLAYSTATION_MAC_PREFIXES = [
  '00:1D:D1',  // PS3/PS4
  '78:C8:81',  // PS4
  '3C:6A:A7',  // PS4
  'F0:BF:97',  // PS4
  '00:D9:D1',  // PS5
  '7C:2F:DB',  // PS5
  'D8:28:C9',  // PS5
];
