// SEULI OS JARVIS — Types fondamentaux

// États possibles d'un appareil
export type DeviceStatus =
  | 'on'
  | 'off'
  | 'standby'
  | 'booting'
  | 'shutting_down'
  | 'connected'
  | 'disconnected'
  | 'unreachable'
  | 'unknown';

// Catégories d'appareils
export type DeviceCategory =
  | 'computer'
  | 'console'
  | 'television'
  | 'speaker'
  | 'light'
  | 'sensor'
  | 'thermostat'
  | 'outlet'
  | 'blinds'
  | 'other';

// Capacités d'un appareil
export interface DeviceCapabilities {
  status?: boolean;
  wake?: boolean;
  shutdown?: boolean;
  restart?: boolean;
  standby?: boolean;
  volume?: boolean;
  brightness?: boolean;
  color?: boolean;
  temperature?: boolean;
}

// Un appareil dans le catalogue
export interface Device {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  category: DeviceCategory;
  status: DeviceStatus;
  connection: 'local_network' | 'bluetooth' | 'wifi' | 'ethernet' | 'cloud' | 'unknown';
  capabilities: DeviceCapabilities;
  authorized: boolean;
  lastSeen: string;
  metadata?: Record<string, unknown>;
}

// Actions possibles
export interface DeviceAction {
  id: string;
  name: string;
  type: 'power' | 'control' | 'info' | 'custom';
  parameters?: Record<string, unknown>;
}

// Commande vocale/textuelle
export interface VoiceCommand {
  text: string;
  intent: string;
  entities: {
    device?: string;
    action?: string;
    room?: string;
    value?: string | number;
  };
  confidence: number;
}

// Réponse JARVIS
export interface JarvisResponse {
  text: string;
  action?: DeviceAction;
  success: boolean;
  error?: string;
}

// Scénario d'automatisation
export interface Automation {
  id: string;
  name: string;
  trigger: {
    type: 'time' | 'event' | 'manual';
    value: string;
  };
  conditions?: Array<{
    device: string;
    status: DeviceStatus;
  }>;
  actions: Array<{
    device: string;
    action: string;
    parameters?: Record<string, unknown>;
  }>;
  enabled: boolean;
}

// Pièce de la maison
export interface Room {
  id: string;
  name: string;
  devices: string[];
  position: {
    x: number;
    y: number;
    z: number;
  };
}
