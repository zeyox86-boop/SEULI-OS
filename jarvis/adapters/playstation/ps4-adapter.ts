/**
 * Adaptateur PlayStation 4
 * Gère la communication avec les consoles PS4
 */

import { PlayStationInfo, PlayStationConnection, PlayStationState } from './playstation-types';
import { detectPlayStationByMAC, parseSSDPResponse, parseMDNSResponse } from './playstation-discovery';
import { getOfficialCapabilities, getKnownLimitations } from './playstation-capabilities';
import { initiatePairing, confirmPairing, testConnection, sendWakeOnLan, disconnect } from './playstation-pairing';

export class PS4Adapter {
  private connection: PlayStationConnection | null = null;
  private discoveredInfo: PlayStationInfo | null = null;

  /**
   * Détecte une PS4 sur le réseau
   */
  async discover(mac?: string, ip?: string, ssdpHeaders?: Record<string, string>, mdnsService?: string): Promise<PlayStationInfo | null> {
    // Méthode 1: Via MAC
    if (mac && ip) {
      const result = detectPlayStationByMAC(mac, ip);
      if (result && result.info.type === 'ps4') {
        this.discoveredInfo = result.info;
        return result.info;
      }
    }

    // Méthode 2: Via SSDP
    if (ssdpHeaders && ip) {
      const result = parseSSDPResponse(ssdpHeaders, ip);
      if (result && result.info.type === 'ps4') {
        this.discoveredInfo = result.info;
        return result.info;
      }
    }

    // Méthode 3: Via mDNS
    if (mdnsService && ip) {
      const result = parseMDNSResponse(mdnsService, '', ip);
      if (result && result.info.type === 'ps4') {
        this.discoveredInfo = result.info;
        return result.info;
      }
    }

    return null;
  }

  /**
   * Appaire la PS4
   */
  async pair(ip: string): Promise<{ pairingCode: string; connection: PlayStationConnection }> {
    const pairingInfo = initiatePairing('ps4', ip, (status) => {
      console.log(`[PS4] Statut appairage: ${status}`);
    });

    const connection = confirmPairing(pairingInfo, ip);
    this.connection = connection;

    return {
      pairingCode: pairingInfo.devicePin || '',
      connection,
    };
  }

  /**
   * Teste la connexion
   */
  async testConnection(): Promise<boolean> {
    if (!this.connection) return false;
    return await testConnection(this.connection);
  }

  /**
   * Allume la PS4 (Wake-on-LAN)
   */
  wakeOnLan(mac: string): boolean {
    if (!this.connection) {
      throw new Error('Console non connectée');
    }
    return sendWakeOnLan(mac, this.connection.ip);
  }

  /**
   * Déconnecte la PS4
   */
  disconnect(): void {
    if (this.connection) {
      this.connection = disconnect(this.connection);
    }
  }

  /**
   * Obtient l'état de connexion
   */
  getConnection(): PlayStationConnection | null {
    return this.connection;
  }

  /**
   * Obtient les capacités
   */
  getCapabilities() {
    return getOfficialCapabilities('ps4');
  }

  /**
   * Obtient les limitations
   */
  getLimitations() {
    return getKnownLimitations('ps4');
  }
}

export const ps4Adapter = new PS4Adapter();
