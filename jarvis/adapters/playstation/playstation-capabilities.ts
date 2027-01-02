/**
 * Capacités des consoles PlayStation
 * Définit ce qui est réellement disponible via les APIs officielles
 */

import { PlayStationType, PlayStationCapabilities } from './playstation-types';

/**
 * Capacités officielles supportées par Sony pour les applications tierces
 * Basé sur la documentation officielle de PlayStation Remote Play et Second Screen
 */
export function getOfficialCapabilities(type: PlayStationType): PlayStationCapabilities {
  return {
    remoteControl: false,       // Non supporté officiellement pour les apps tierces
    screenMirroring: false,     // Nécessite Remote Play officiel
    gameStreaming: false,       // Nécessite Remote Play officiel
    mediaControl: false,        // Second Screen API limitée
    powerControl: true,         // Wake-on-LAN supporté
    notifications: false,       // Non supporté officiellement
  };
}

/**
 * Vérifie si une capacité est disponible pour ce type de console
 */
export function isCapabilityAvailable(
  type: PlayStationType,
  capability: keyof PlayStationCapabilities
): boolean {
  const capabilities = getOfficialCapabilities(type);
  return capabilities[capability];
}

/**
 * Liste les capacités disponibles sous forme de texte
 */
export function getAvailableCapabilitiesList(type: PlayStationType): string[] {
  const capabilities = getOfficialCapabilities(type);
  const available: string[] = [];

  if (capabilities.powerControl) {
    available.push('Allumage à distance (Wake-on-LAN)');
  }

  return available;
}

/**
 * Liste les limitations connues
 */
export function getKnownLimitations(type: PlayStationType): string[] {
  return [
    'Contrôle à distance non disponible (nécessite Remote Play officiel)',
    'Streaming de jeux non disponible (nécessite Remote Play officiel)',
    'Contrôle média limité (Seconde Écran requis)',
    'Pas d\'accès aux notifications système',
    'Pas d\'accès à l\'interface utilisateur',
    'Wake-on-LAN nécessite que la console soit en mode veille',
  ];
}

/**
 * Documentation officielle Sony
 */
export const OFFICIAL_SONY_APIS = {
  remotePlay: {
    name: 'PlayStation Remote Play',
    url: 'https://remoteplay.dl.playstation.net/',
    description: 'Application officielle pour streaming à distance',
    thirdPartyAccess: false,
  },
  secondScreen: {
    name: 'Second Screen API',
    url: 'https://www.playstation.com/en-us/support/',
    description: 'API pour contrôle média basique (PS4 uniquement)',
    thirdPartyAccess: true,
    limitations: [
      'Contrôle lecture/pause/stop uniquement',
      'Navigation dans les menus média',
      'Pas de contrôle des jeux',
      'Déprécié sur PS5',
    ],
  },
  wakeOnLan: {
    name: 'Wake-on-LAN',
    description: 'Allumage à distance via paquet magique',
    thirdPartyAccess: true,
    requirements: [
      'Console en mode veille (pas éteinte)',
      'Option "Reste connecté à Internet" activée',
      'Adresse MAC connue',
    ],
  },
};
