/**
 * Tests pour le compagnon Windows
 * Tests unitaires isolés
 */

import { describe, it, expect } from 'vitest';
import {
  registerCompanion,
  sendHeartbeat,
  executeCommand,
  sendWakeOnLan,
  getAuthorizedCommands,
  requiresConfirmation,
} from '../applications/desktop/src/agent/windows-companion';

describe('Windows Companion', () => {
  const mockConfig = {
    jarvisUrl: 'http://localhost:3000',
    companionPort: 8080,
    deviceId: 'test-device-123',
    authToken: 'test-token-abc',
    allowedCommands: ['wake-on-lan', 'get-status'],
  };

  describe('registerCompanion', () => {
    it('should register with JARVIS', async () => {
      const result = await registerCompanion(mockConfig);
      expect(result.deviceId).toBe('test-device-123');
      expect(result.token).toBe('test-token-abc');
    });
  });

  describe('sendHeartbeat', () => {
    it('should send heartbeat', async () => {
      const state = await sendHeartbeat(mockConfig);
      expect(state.deviceId).toBe('test-device-123');
      expect(state.registered).toBe(true);
      expect(state.lastHeartbeat).toBeDefined();
    });
  });

  describe('executeCommand', () => {
    it('should execute authorized command', async () => {
      const result = await executeCommand(mockConfig, 'get-status');
      expect(result.success).toBe(true);
    });

    it('should reject unauthorized command', async () => {
      const result = await executeCommand(mockConfig, 'format-disk');
      expect(result.success).toBe(false);
      expect(result.error).toContain('non autorisée');
    });
  });

  describe('sendWakeOnLan', () => {
    it('should send Wake-on-LAN packet', () => {
      const result = sendWakeOnLan('AA:BB:CC:DD:EE:FF');
      expect(result).toBe(true);
    });
  });

  describe('getAuthorizedCommands', () => {
    it('should return list of authorized commands', () => {
      const commands = getAuthorizedCommands();
      expect(commands.length).toBeGreaterThan(0);
      expect(commands.some(c => c.command === 'wake-on-lan')).toBe(true);
    });
  });

  describe('requiresConfirmation', () => {
    it('should require confirmation for shutdown', () => {
      expect(requiresConfirmation('shutdown')).toBe(true);
    });

    it('should not require confirmation for get-status', () => {
      expect(requiresConfirmation('get-status')).toBe(false);
    });

    it('should return false for unknown command', () => {
      expect(requiresConfirmation('unknown')).toBe(false);
    });
  });
});
