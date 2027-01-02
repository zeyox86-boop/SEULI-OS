/**
 * SEULI OS — Device Manager Types
 * Types fondamentaux pour le système de contrôle à distance
 */

/**
 * État d'un appareil dans le système
 */
export type DeviceState =
  | 'online'
  | 'offline'
  | 'standby'
  | 'booting'
  | 'shutting_down'
  | 'unreachable'
  | 'unknown';

/**
 * Catégorie d'appareil
 */
export type DeviceCategory =
  | 'computer'
  | 'console'
  | 'television'
  | 'smartphone'
  | 'tablet'
  | 'printer'
  | 'router'
  | 'speaker'
  | 'light'
  | 'sensor'
  | 'thermostat'
  | 'appliance'
  | 'iot'
  | 'other';

/**
 * Méthode de connexion
 */
export type ConnectionType =
  | 'local_network'
  | 'wifi'
  | 'ethernet'
  | 'bluetooth'
  | 'cloud'
  | 'usb'
  | 'hdmi_cec'
  | 'matter'
  | 'unknown';

/**
 * Identifiant unique d'un appareil
 */
export interface DeviceIdentity {
  id: string;
  mac?: string;
  ip?: string;
  hostname?: string;
  serial?: string;
}

/**
 * Capacité réellement disponible sur un appareil
 * MUST be backed by a real adapter implementation
 */
export interface DeviceCapability {
  action: string;
  label: string;
  description: string;
  available: true; // Always true — unavailable capabilities must NOT be listed
  requiresConfirmation: boolean;
  parameters?: Record<string, ParameterSpec>;
  adapterId: string;
  documentation?: string;
}

/**
 * Spécification d'un paramètre de capacité
 */
export interface ParameterSpec {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'enum';
  required: boolean;
  defaultValue?: unknown;
  enum?: string[];
  min?: number;
  max?: number;
  description?: string;
}

/**
 * Appareil enregistré dans le système
 */
export interface ManagedDevice {
  // Identité
  id: string;
  customName: string;
  
  // Réseau
  ip?: string;
  mac?: string;
  hostname?: string;
  
  // Identification
  manufacturer?: string;
  model?: string;
  deviceType: DeviceCategory;
  category: DeviceCategory;
  
  // État
  state: DeviceState;
  connectionType: ConnectionType;
  lastSeen: string;
  
  // Adaptateur
  adapterId: string;
  capabilities: DeviceCapability[];
  
  // Permissions
  permissions: DevicePermissions;
  
  // Localisation
  room?: string;
  
  // Métadonnées
  services?: string[];
  protocols?: string[];
  notes?: string;
  
  // Temporal
  addedAt: string;
  isFirstTimeSetup: boolean;
}

/**
 * Permissions d'un appareil
 */
export interface DevicePermissions {
  discoveryAllowed: boolean;
  controlAllowed: boolean;
  dataAllowed: boolean;
  grantedAt?: string;
  grantedBy?: string;
  revokedAt?: string;
  revokedBy?: string;
}

/**
 * Résultat d'une action de contrôle
 */
export interface ControlResult {
  success: boolean;
  deviceId: string;
  action: string;
  confirmed: boolean; // Was the result actually confirmed by the device?
  message: string;
  error?: string;
  timestamp: string;
  adapterId: string;
  details?: Record<string, unknown>;
}

/**
 * Commande personnalisée
 */
export interface CustomCommand {
  id: string;
  name: string;
  icon: string;
  description?: string;
  
  // Cible
  deviceId: string;
  capabilityAction: string;
  
  // Paramètres
  parameters: Record<string, unknown>;
  
  // Métadonnées
  createdAt: string;
  lastUsed?: string;
  usageCount: number;
}

/**
 * Scénario (combinaison de commandes)
 */
export interface Scenario {
  id: string;
  name: string;
  icon: string;
  description?: string;
  
  commands: Array<{
    customCommandId: string;
    delayMs?: number;
  }>;
  
  createdAt: string;
  enabled: boolean;
}

/**
 * Contrat d'un adaptateur d'appareil
 */
export interface DeviceAdapter {
  /** Identifiant unique de l'adaptateur */
  readonly id: string;
  
  /** Nom humain de l'adaptateur */
  readonly name: string;
  
  /** Fabricants supportés */
  readonly manufacturers: string[];
  
  /** Vérifie si cet adaptateur peut gérer un appareil */
  canHandle(device: Partial<ManagedDevice>): boolean;
  
  /** Découvre les capacités réelles de l'appareil */
  discoverCapabilities(device: ManagedDevice): Promise<DeviceCapability[]>;
  
  /** Vérifie si l'appareil est joignable */
  ping(device: ManagedDevice): Promise<boolean>;
  
  /** Exécute une action sur l'appareil */
  execute(device: ManagedDevice, action: string, params?: Record<string, unknown>): Promise<ControlResult>;
  
  /** Déconnecte proprement l'appareil */
  disconnect(device: ManagedDevice): Promise<void>;
}

/**
 * Résultat d'un scan réseau
 */
export interface ScanResult {
  timestamp: string;
  durationMs: number;
  interfaces: NetworkInterface[];
  devices: DiscoveredNetworkDevice[];
  errors: string[];
}

/**
 * Interface réseau
 */
export interface NetworkInterface {
  name: string;
  address: string;
  subnet: string;
  mac?: string;
  active: boolean;
}

/**
 * Appareil découvert sur le réseau
 */
export interface DiscoveredNetworkDevice {
  ip: string;
  mac?: string;
  hostname?: string;
  manufacturer?: string;
  deviceType: DeviceCategory;
  confidence: number;
  discoveryMethod: string;
  services?: string[];
  protocols?: string[];
}
