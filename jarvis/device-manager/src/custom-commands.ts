/**
 * SEULI OS — Custom Command Manager
 * Gestion des commandes personnalisées et des scénarios
 */

import { CustomCommand, Scenario, ControlResult } from './types';
import { deviceControl } from './device-control';
import { deviceRegistry } from './device-registry';
import { devicePersistence } from './device-persistence';

export class CustomCommandManager {
  private commands: Map<string, CustomCommand> = new Map();
  private scenarios: Map<string, Scenario> = new Map();

  /**
   * Initialise le gestionnaire (charge depuis la persistance)
   */
  async init(): Promise<void> {
    // Charger les commandes
    const savedCommands = await devicePersistence.loadAllCommands();
    for (const cmd of savedCommands) {
      this.commands.set(cmd.id, cmd);
    }

    // Charger les scénarios
    const savedScenarios = await devicePersistence.loadAllScenarios();
    for (const scenario of savedScenarios) {
      this.scenarios.set(scenario.id, scenario);
    }

    console.log(`[CustomCommandManager] ${this.commands.size} commandes, ${this.scenarios.size} scénarios chargés`);
  }

  // === COMMANDES PERSONNALISÉES ===

  /**
   * Crée une nouvelle commande personnalisée
   */
  async createCommand(params: {
    name: string;
    icon: string;
    deviceId: string;
    capabilityAction: string;
    description?: string;
    parameters?: Record<string, unknown>;
  }): Promise<CustomCommand> {
    // Vérifier que l'appareil existe
    const device = deviceRegistry.get(params.deviceId);
    if (!device) {
      throw new Error(`Appareil "${params.deviceId}" introuvable`);
    }

    // Vérifier que la capacité existe
    const capability = device.capabilities.find(
      cap => cap.action === params.capabilityAction && cap.available
    );
    if (!capability) {
      throw new Error(`Capacité "${params.capabilityAction}" non disponible sur ${device.customName}`);
    }

    const command: CustomCommand = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: params.name,
      icon: params.icon,
      description: params.description,
      deviceId: params.deviceId,
      capabilityAction: params.capabilityAction,
      parameters: params.parameters || {},
      createdAt: new Date().toISOString(),
      usageCount: 0,
    };

    this.commands.set(command.id, command);
    await devicePersistence.saveCommand(command);

    return command;
  }

  /**
   * Exécute une commande personnalisée
   */
  async executeCommand(commandId: string): Promise<ControlResult> {
    const command = this.commands.get(commandId);
    if (!command) {
      return {
        success: false,
        deviceId: '',
        action: 'custom_command',
        confirmed: false,
        message: `Commande "${commandId}" introuvable`,
        error: 'COMMAND_NOT_FOUND',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      };
    }

    // Vérifier que l'appareil existe toujours
    const device = deviceRegistry.get(command.deviceId);
    if (!device) {
      return {
        success: false,
        deviceId: command.deviceId,
        action: command.capabilityAction,
        confirmed: false,
        message: `Appareil "${command.deviceId}" n'existe plus`,
        error: 'DEVICE_REMOVED',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      };
    }

    // Exécuter
    const result = await deviceControl.execute(
      command.deviceId,
      command.capabilityAction,
      command.parameters
    );

    // Mettre à jour les stats d'utilisation
    if (result.success) {
      command.lastUsed = new Date().toISOString();
      command.usageCount++;
      await devicePersistence.saveCommand(command);
    }

    return result;
  }

  /**
   * Modifie une commande personnalisée
   */
  async updateCommand(
    commandId: string,
    updates: Partial<Pick<CustomCommand, 'name' | 'icon' | 'description' | 'parameters'>>
  ): Promise<CustomCommand | null> {
    const command = this.commands.get(commandId);
    if (!command) return null;

    const updated = { ...command, ...updates };
    this.commands.set(commandId, updated);
    await devicePersistence.saveCommand(updated);
    return updated;
  }

  /**
   * Supprime une commande personnalisée
   */
  async deleteCommand(commandId: string): Promise<boolean> {
    const existed = this.commands.has(commandId);
    this.commands.delete(commandId);
    if (existed) {
      await devicePersistence.deleteCommand(commandId);
    }
    return existed;
  }

  /**
   * Liste toutes les commandes
   */
  getAllCommands(): CustomCommand[] {
    return Array.from(this.commands.values());
  }

  /**
   * Liste les commandes pour un appareil
   */
  getCommandsForDevice(deviceId: string): CustomCommand[] {
    return this.getAllCommands().filter(cmd => cmd.deviceId === deviceId);
  }

  // === SCÉNARIOS ===

  /**
   * Crée un nouveau scénario
   */
  async createScenario(params: {
    name: string;
    icon: string;
    description?: string;
    commands: Array<{ customCommandId: string; delayMs?: number }>;
  }): Promise<Scenario> {
    // Vérifier que toutes les commandes existent
    for (const cmdRef of params.commands) {
      if (!this.commands.has(cmdRef.customCommandId)) {
        throw new Error(`Commande "${cmdRef.customCommandId}" introuvable`);
      }
    }

    const scenario: Scenario = {
      id: `scenario-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: params.name,
      icon: params.icon,
      description: params.description,
      commands: params.commands,
      createdAt: new Date().toISOString(),
      enabled: true,
    };

    this.scenarios.set(scenario.id, scenario);
    await devicePersistence.saveScenario(scenario);

    return scenario;
  }

  /**
   * Exécute un scénario (séquentiel avec délais)
   */
  async executeScenario(scenarioId: string): Promise<ControlResult[]> {
    const scenario = this.scenarios.get(scenarioId);
    if (!scenario) {
      return [{
        success: false,
        deviceId: '',
        action: 'scenario',
        confirmed: false,
        message: `Scénario "${scenarioId}" introuvable`,
        error: 'SCENARIO_NOT_FOUND',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      }];
    }

    if (!scenario.enabled) {
      return [{
        success: false,
        deviceId: '',
        action: 'scenario',
        confirmed: false,
        message: `Scénario "${scenario.name}" désactivé`,
        error: 'SCENARIO_DISABLED',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      }];
    }

    const results: ControlResult[] = [];

    for (const cmdRef of scenario.commands) {
      const result = await this.executeCommand(cmdRef.customCommandId);
      results.push(result);

      if (cmdRef.delayMs && cmdRef.delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, cmdRef.delayMs));
      }

      // Arrêter si une commande échoue (optionnel)
      if (!result.success) {
        results.push({
          success: false,
          deviceId: '',
          action: 'scenario_abort',
          confirmed: false,
          message: 'Scénario arrêté suite à un échec',
          error: 'SCENARIO_ABORTED',
          timestamp: new Date().toISOString(),
          adapterId: 'unknown',
        });
        break;
      }
    }

    return results;
  }

  /**
   * Active/désactive un scénario
   */
  toggleScenario(scenarioId: string): boolean {
    const scenario = this.scenarios.get(scenarioId);
    if (!scenario) return false;
    scenario.enabled = !scenario.enabled;
    devicePersistence.saveScenario(scenario);
    return scenario.enabled;
  }

  /**
   * Liste tous les scénarios
   */
  getAllScenarios(): Scenario[] {
    return Array.from(this.scenarios.values());
  }
}

export const customCommandManager = new CustomCommandManager();
