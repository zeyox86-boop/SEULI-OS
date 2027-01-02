/**
 * Appairage des consoles PlayStation
 * Gère le processus de connexion sécurisé
 */

import { PlayStationType, PlayStationPairingInfo, PlayStationConnection, PlayStationState } from './playstation-types';
import { getOfficialCapabilities } from './playstation-capabilities';

export type PairingCallback = (status: PlayStationPairingInfo['status'], connection?: PlayStationConnection) => void;

/**
 * Initialise le processus d'appairage
 * Note: Sony ne fournit pas d'API publique pour l'appairage complet
 * Cette fonction simule le processus pour montrer l'interface
 */
export function initiatePairing(
  type: PlayStationType,
  ip: string,
  callback: PairingCallback
): PlayStationPairingInfo {
  // Générer un code d'appairage aléatoire (pour demonstration)
  const pairingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  const pairingInfo: PlayStationPairingInfo = {
    type,
    devicePin: pairingCode,
    status: 'pending',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes
  };

  // Dans une vraie implémentation, on enverrait ce code à la console
  // Pour l'instant, on simule l'attente
  setTimeout(() => {
    callback('expired');
  }, 5 * 60 * 1000);

  return pairingInfo;
}

/**
 * Confirme l'appairage (après validation utilisateur)
 */
export function confirmPairing(
  pairingInfo: PlayStationPairingInfo,
  ip: string
): PlayStationConnection {
  if (pairingInfo.status !== 'pending') {
    throw new Error('Appairage non en attente');
  }

  const connection: PlayStationConnection = {
    type: pairingInfo.type,
    ip,
    state: 'paired',
    capabilities: getOfficialCapabilities(pairingInfo.type),
    pairedAt: new Date().toISOString(),
  };

  pairingInfo.status = 'confirmed';
  pairingInfo.pairingCode = pairingInfo.devicePin;

  return connection;
}

/**
 * Teste la connexion à la console
 */
export async function testConnection(connection: PlayStationConnection): Promise<boolean> {
  // Vérifier si la console est joignable via ping
  try {
    const response = await fetch(`http://${connection.ip}:997/deviceinfo.xml`, {
      method: 'GET',
      mode: 'no-cors',
      signal: AbortSignal.timeout(5000),
    });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Envoie un paquet Wake-on-LAN à la console
 */
export function sendWakeOnLan(mac: string, ip: string): boolean {
  // Dans une vraie implémentation Tauri, on enverrait un paquet UDP magique
  // Pour l'instant, on retourne true pour simulation
  
  // Format du paquet magique: 6 bytes FF + 16 repetitions de l'adresse MAC
  const magicPacket = new Uint8Array(102);
  magicPacket.fill(0xFF, 0, 6);
  
  const macBytes = mac.split(':').map(b => parseInt(b, 16));
  for (let i = 0; i < 16; i++) {
    magicPacket.set(macBytes, 6 + i * 6);
  }

  // Log pour debug
  console.log(`[PlayStation] Envoi Wake-on-LAN à ${mac} (${ip})`);
  
  return true;
}

/**
 * Déconnecte la console
 */
export function disconnect(connection: PlayStationConnection): PlayStationConnection {
  return {
    ...connection,
    state: 'online' as PlayStationState,
    connectedAt: undefined,
  };
}
