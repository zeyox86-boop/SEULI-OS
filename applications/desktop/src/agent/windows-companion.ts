/**
 * Compagnon Windows pour SEULI OS JARVIS
 * Agent léger qui s'exécute sur les PC Windows 11
 * Communique avec JARVIS via HTTP local authentifié
 */

export interface CompanionConfig {
  jarvisUrl: string;
  companionPort: number;
  deviceId: string;
  authToken: string;
  allowedCommands: string[];
}

export interface CompanionState {
  deviceId: string;
  hostname: string;
  os: string;
  uptime: number;
  cpuUsage: number;
  memoryUsage: number;
  networkInterfaces: NetworkInterfaceInfo[];
  lastHeartbeat: string;
  registered: boolean;
}

export interface NetworkInterfaceInfo {
  name: string;
  ip: string;
  mac: string;
  active: boolean;
}

export interface AuthorizedCommand {
  command: string;
  requiresConfirmation: boolean;
  description: string;
}

const AUTHORIZED_COMMANDS: AuthorizedCommand[] = [
  {
    command: 'wake-on-lan',
    requiresConfirmation: false,
    description: 'Envoie un paquet Wake-on-LAN',
  },
  {
    command: 'get-status',
    requiresConfirmation: false,
    description: 'Retourne l\'état du système',
  },
  {
    command: 'shutdown',
    requiresConfirmation: true,
    description: 'Éteint le PC (nécessite confirmation)',
  },
  {
    command: 'restart',
    requiresConfirmation: true,
    description: 'Redémarre le PC (nécessite confirmation)',
  },
];

/**
 * Enregistre le compagnon auprès de JARVIS
 */
export async function registerCompanion(config: CompanionConfig): Promise<{ deviceId: string; token: string }> {
  const hostname = window.navigator.userAgent.includes('Windows') ? 'Windows-PC' : 'Unknown';
  
  const registration = {
    hostname,
    os: 'Windows 11',
    timestamp: new Date().toISOString(),
  };

  // Dans une vraie implémentation, on appellerait l'API JARVIS
  console.log('[Companion] Registration:', registration);
  
  return {
    deviceId: config.deviceId,
    token: config.authToken,
  };
}

/**
 * Envoie un heartbeat à JARVIS
 */
export async function sendHeartbeat(config: CompanionConfig): Promise<CompanionState> {
  const state: CompanionState = {
    deviceId: config.deviceId,
    hostname: 'Windows-PC',
    os: 'Windows 11',
    uptime: 0,
    cpuUsage: 0,
    memoryUsage: 0,
    networkInterfaces: [],
    lastHeartbeat: new Date().toISOString(),
    registered: true,
  };

  // Dans une vraie implémentation Tauri, on récupérerait les vraies métriques
  return state;
}

/**
 * Exécute une commande autorisée
 */
export async function executeCommand(
  config: CompanionConfig,
  command: string,
  params?: Record<string, unknown>
): Promise<{ success: boolean; result?: unknown; error?: string }> {
  // Vérifier que la commande est autorisée
  const authorizedCmd = AUTHORIZED_COMMANDS.find(c => c.command === command);
  
  if (!authorizedCmd) {
    return {
      success: false,
      error: `Commande non autorisée: ${command}`,
    };
  }

  // Vérifier la confirmation si nécessaire
  if (authorizedCmd.requiresConfirmation) {
    const confirmed = window.confirm(
      `JARVIS demande d'exécuter: ${authorizedCmd.description}\n\nVoulez-vous autoriser cette action ?`
    );
    
    if (!confirmed) {
      return {
        success: false,
        error: 'Action refusée par l\'utilisateur',
      };
    }
  }

  // Exécuter la commande (simulation pour l'instant)
  console.log(`[Companion] Executing: ${command}`, params);
  
  return {
    success: true,
    result: { command, executed: true },
  };
}

/**
 * Envoie un paquet Wake-on-LAN
 */
export function sendWakeOnLan(mac: string): boolean {
  // Dans une vraie implémentation Tauri, on enverrait un paquet UDP
  console.log(`[Companion] Wake-on-LAN: ${mac}`);
  return true;
}

/**
 * Obtient les commandes autorisées
 */
export function getAuthorizedCommands(): AuthorizedCommand[] {
  return AUTHORIZED_COMMANDS;
}

/**
 * Vérifie si une commande nécessite une confirmation
 */
export function requiresConfirmation(command: string): boolean {
  const cmd = AUTHORIZED_COMMANDS.find(c => c.command === command);
  return cmd?.requiresConfirmation ?? false;
}
