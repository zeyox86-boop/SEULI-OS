// SEULI OS JARVIS — Moteur vocal (Texte d'abord, voix plus tard)

import { VoiceCommand, JarvisResponse } from './types';
import { DeviceCatalog } from './device-catalog';
import { DeviceControl } from './device-control';

interface CommandPattern {
  intent: string;
  patterns: RegExp[];
}

export class VoiceEngine {
  private patterns: CommandPattern[];

  constructor(
    private catalog: DeviceCatalog,
    private control: DeviceControl
  ) {
    this.patterns = [
      {
        intent: 'restart',
        patterns: [
          /^redémarre\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^redémarrer\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
        ],
      },
      {
        intent: 'standby',
        patterns: [
          /^mets\s+(?:mon|ma|mes|le|la|les)\s+(.+)\s+en\s+veille/i,
          /^veille\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
        ],
      },
      {
        intent: 'turn_on',
        patterns: [
          /^allume\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^démarre\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^active\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
        ],
      },
      {
        intent: 'turn_off',
        patterns: [
          /^éteins\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^éteindre\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^arrête\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^coupe\s+(?:mon|ma|mes|le|la|les)\s+(.+)/i,
        ],
      },
      {
        intent: 'status',
        patterns: [
          /^(?:quel\s+est\s+|quel\s+sont\s+|affiche?|montre|montre[- ]?moi\s+)?(?:l[''']|le|la|les)\s+(?:état|statut)\s+(?:de\s+)?(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^(?:état|statut)\s+(?:de\s+)?(?:mon|ma|mes|le|la|les)\s+(.+)/i,
          /^(?:mon|ma|mes|le|la|les)\s+(.+)\s+(?:est[- ]?il|est[- ]?elle|sont[- ]?ils|sont[- ]?elles)\s+(?:allumé|éteint|en\s+veille)/i,
        ],
      },
      {
        intent: 'list_devices',
        patterns: [
          /^(?:qu[''']?est[- ]?ce\s+qui\s+est|quels?\s+appareils?|montre|liste|affiche?)\s+(?:connecté|allumé|disponible)/i,
          /^(?:mes|les)\s+appareils?/i,
          /^(?:tout|tous)\s+(?:mes|les)\s+appareils?/i,
        ],
      },
      {
        intent: 'turn_off_all',
        patterns: [
          /^éteins\s+(?:tout|tous\s+les\s+appareils?)/i,
          /^éteindre\s+(?:tout|tous\s+les\s+appareils?)/i,
          /^arrête\s+(?:tout|tous\s+les\s+appareils?)/i,
        ],
      },
      {
        intent: 'room_on',
        patterns: [
          /^allume\s+(?:les\s+appareils?|tout)\s+(?:du|de\s+la|de\s+l['''])\s+(.+)/i,
        ],
      },
      {
        intent: 'room_off',
        patterns: [
          /^éteins\s+(?:les\s+appareils?|tout)\s+(?:du|de\s+la|de\s+l['''])\s+(.+)/i,
        ],
      },
      {
        intent: 'help',
        patterns: [
          /^aide$/i,
          /^help$/i,
          /^que\s+peux[- ]?tu\s+faire/i,
          /^commandes?$/i,
        ],
      },
    ];
  }

  // Traiter une commande textuelle
  async processCommand(text: string): Promise<JarvisResponse> {
    const trimmedText = text.trim();

    if (!trimmedText) {
      return {
        text: 'Je n\'ai pas compris votre commande',
        success: false,
        error: 'EMPTY_COMMAND',
      };
    }

    // Reconnaître l'intention
    const command = this.recognizeIntent(trimmedText);

    if (!command) {
      return {
        text: 'Je n\'ai pas compris votre commande. Tapez "aide" pour voir les commandes disponibles.',
        success: false,
        error: 'UNKNOWN_INTENT',
      };
    }

    // Exécuter l'action
    return await this.executeCommand(command);
  }

  // Reconnaître l'intention d'une commande
  private recognizeIntent(text: string): VoiceCommand | null {
    for (const pattern of this.patterns) {
      for (const regex of pattern.patterns) {
        const match = text.match(regex);

        if (match) {
          const entity = match[1]?.trim();

          return {
            text,
            intent: pattern.intent,
            entities: {
              device: entity,
            },
            confidence: 0.9,
          };
        }
      }
    }

    return null;
  }

  // Exécuter une commande reconnue
  private async executeCommand(command: VoiceCommand): Promise<JarvisResponse> {
    switch (command.intent) {
      case 'turn_on':
        return await this.handleTurnOn(command);
      case 'turn_off':
        return await this.handleTurnOff(command);
      case 'standby':
        return await this.handleStandby(command);
      case 'restart':
        return await this.handleRestart(command);
      case 'status':
        return await this.handleStatus(command);
      case 'list_devices':
        return this.handleListDevices();
      case 'turn_off_all':
        return await this.control.turnOffAll();
      case 'room_on':
        return await this.handleRoomOn(command);
      case 'room_off':
        return await this.handleRoomOff(command);
      case 'help':
        return this.handleHelp();
      default:
        return {
          text: 'Commande non supportée',
          success: false,
          error: 'UNSUPPORTED_INTENT',
        };
    }
  }

  private async handleTurnOn(command: VoiceCommand): Promise<JarvisResponse> {
    const deviceName = command.entities.device;

    if (!deviceName) {
      return {
        text: 'Quel appareil voulez-vous allumer ?',
        success: false,
        error: 'MISSING_DEVICE',
      };
    }

    const device = this.catalog.findDeviceByName(deviceName);

    if (!device) {
      return {
        text: `Appareil "${deviceName}" introuvable. Tapez "mes appareils" pour voir la liste.`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    return await this.control.turnOn(device.id);
  }

  private async handleTurnOff(command: VoiceCommand): Promise<JarvisResponse> {
    const deviceName = command.entities.device;

    if (!deviceName) {
      return {
        text: 'Quel appareil voulez-vous éteindre ?',
        success: false,
        error: 'MISSING_DEVICE',
      };
    }

    const device = this.catalog.findDeviceByName(deviceName);

    if (!device) {
      return {
        text: `Appareil "${deviceName}" introuvable.`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    return await this.control.turnOff(device.id);
  }

  private async handleStandby(command: VoiceCommand): Promise<JarvisResponse> {
    const deviceName = command.entities.device;

    if (!deviceName) {
      return {
        text: 'Quel appareil voulez-vous mettre en veille ?',
        success: false,
        error: 'MISSING_DEVICE',
      };
    }

    const device = this.catalog.findDeviceByName(deviceName);

    if (!device) {
      return {
        text: `Appareil "${deviceName}" introuvable.`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    return await this.control.standby(device.id);
  }

  private async handleRestart(command: VoiceCommand): Promise<JarvisResponse> {
    const deviceName = command.entities.device;

    if (!deviceName) {
      return {
        text: 'Quel appareil voulez-vous redémarrer ?',
        success: false,
        error: 'MISSING_DEVICE',
      };
    }

    const device = this.catalog.findDeviceByName(deviceName);

    if (!device) {
      return {
        text: `Appareil "${deviceName}" introuvable.`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    return await this.control.restart(device.id);
  }

  private async handleStatus(command: VoiceCommand): Promise<JarvisResponse> {
    const deviceName = command.entities.device;

    if (!deviceName) {
      return {
        text: 'Quel appareil voulez-vous vérifier ?',
        success: false,
        error: 'MISSING_DEVICE',
      };
    }

    const device = this.catalog.findDeviceByName(deviceName);

    if (!device) {
      return {
        text: `Appareil "${deviceName}" introuvable.`,
        success: false,
        error: 'DEVICE_NOT_FOUND',
      };
    }

    return await this.control.getInfo(device.id);
  }

  private handleListDevices(): JarvisResponse {
    const devices = this.catalog.getAllDevices();

    if (devices.length === 0) {
      return {
        text: 'Aucun appareil enregistré. Ajoutez des appareils pour commencer.',
        success: true,
      };
    }

    const byStatus = {
      on: devices.filter((d) => d.status === 'on'),
      off: devices.filter((d) => d.status === 'off'),
      standby: devices.filter((d) => d.status === 'standby'),
      other: devices.filter(
        (d) => !['on', 'off', 'standby'].includes(d.status)
      ),
    };

    let text = `Vous avez ${devices.length} appareil${devices.length > 1 ? 's' : ''}:\n\n`;

    if (byStatus.on.length > 0) {
      text += `Allumés (${byStatus.on.length}):\n`;
      text += byStatus.on.map((d) => `  • ${d.name}`).join('\n');
      text += '\n\n';
    }

    if (byStatus.off.length > 0) {
      text += `Éteints (${byStatus.off.length}):\n`;
      text += byStatus.off.map((d) => `  • ${d.name}`).join('\n');
      text += '\n\n';
    }

    if (byStatus.standby.length > 0) {
      text += `En veille (${byStatus.standby.length}):\n`;
      text += byStatus.standby.map((d) => `  • ${d.name}`).join('\n');
      text += '\n\n';
    }

    return {
      text,
      success: true,
    };
  }

  private async handleRoomOn(command: VoiceCommand): Promise<JarvisResponse> {
    const roomName = command.entities.device;

    if (!roomName) {
      return {
        text: 'Quelle pièce voulez-vous allumer ?',
        success: false,
        error: 'MISSING_ROOM',
      };
    }

    // TODO: Implémenter la recherche de pièce par nom
    return {
      text: `Allumage des appareils de ${roomName}... (fonctionnalité en développement)`,
      success: false,
      error: 'NOT_IMPLEMENTED',
    };
  }

  private async handleRoomOff(command: VoiceCommand): Promise<JarvisResponse> {
    const roomName = command.entities.device;

    if (!roomName) {
      return {
        text: 'Quelle pièce voulez-vous éteindre ?',
        success: false,
        error: 'MISSING_ROOM',
      };
    }

    // TODO: Implémenter la recherche de pièce par nom
    return {
      text: `Extinction des appareils de ${roomName}... (fonctionnalité en développement)`,
      success: false,
      error: 'NOT_IMPLEMENTED',
    };
  }

  private handleHelp(): JarvisResponse {
    const commands = [
      'allume [appareil] - Allumer un appareil',
      'éteins [appareil] - Éteindre un appareil',
      'mets [appareil] en veille - Mettre en veille',
      'redémarre [appareil] - Redémarrer',
      'état de [appareil] - Vérifier le statut',
      'mes appareils - Liste des appareils',
      'éteins tout - Éteindre tous les appareils',
      'allume les appareils du [salon] - Allumer une pièce',
      'aide - Afficher cette aide',
    ];

    return {
      text: `Commandes disponibles:\n\n${commands.map((c) => `  • ${c}`).join('\n')}`,
      success: true,
    };
  }
}
