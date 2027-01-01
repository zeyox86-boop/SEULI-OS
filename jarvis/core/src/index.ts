// SEULI OS JARVIS — Core Engine

export { DeviceCatalog } from './device-catalog';
export { DeviceControl } from './device-control';
export { VoiceEngine } from './voice-engine';
export type {
  Device,
  DeviceCategory,
  DeviceStatus,
  DeviceCapabilities,
  DeviceAction,
  VoiceCommand,
  JarvisResponse,
  Automation,
  Room,
} from './types';

// Factory pour créer une instance complète de JARVIS
import { DeviceCatalog } from './device-catalog';
import { DeviceControl } from './device-control';
import { VoiceEngine } from './voice-engine';

export interface JarvisInstance {
  catalog: DeviceCatalog;
  control: DeviceControl;
  voice: VoiceEngine;
}

export function createJarvis(): JarvisInstance {
  const catalog = new DeviceCatalog();
  const control = new DeviceControl(catalog);
  const voice = new VoiceEngine(catalog, control);

  return { catalog, control, voice };
}
