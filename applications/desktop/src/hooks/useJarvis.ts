import { useState, useEffect, useCallback } from 'react';
import { createJarvis } from '@jarvis-core/index';
import { Device, JarvisResponse } from '@jarvis-core/types';

const jarvisInstance = createJarvis();

export function useJarvis() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    refreshDevices();
  }, []);

  const refreshDevices = useCallback(() => {
    const allDevices = jarvisInstance.catalog.getAllDevices();
    setDevices(allDevices);
  }, []);

  const addDevice = useCallback((device: Device) => {
    const success = jarvisInstance.catalog.addDevice(device);
    if (success) {
      refreshDevices();
    }
    return success;
  }, [refreshDevices]);

  const removeDevice = useCallback((deviceId: string) => {
    const success = jarvisInstance.catalog.removeDevice(deviceId);
    if (success) {
      refreshDevices();
    }
    return success;
  }, [refreshDevices]);

  const updateDevice = useCallback((deviceId: string, updates: Partial<Device>) => {
    const success = jarvisInstance.catalog.updateDevice(deviceId, updates);
    if (success) {
      refreshDevices();
    }
    return success;
  }, [refreshDevices]);

  const getDevice = useCallback((deviceId: string) => {
    return jarvisInstance.catalog.getDevice(deviceId);
  }, []);

  return {
    devices,
    isLoading,
    addDevice,
    removeDevice,
    updateDevice,
    getDevice,
    refreshDevices,
    catalog: jarvisInstance.catalog,
  };
}

export function useDeviceControl() {
  const [isLoading, setIsLoading] = useState(false);
  const [lastResponse, setLastResponse] = useState<JarvisResponse | null>(null);

  const jarvisInstance = createJarvis();

  const turnOn = useCallback(async (deviceId: string) => {
    setIsLoading(true);
    try {
      const response = await jarvisInstance.control.turnOn(deviceId);
      setLastResponse(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const turnOff = useCallback(async (deviceId: string) => {
    setIsLoading(true);
    try {
      const response = await jarvisInstance.control.turnOff(deviceId);
      setLastResponse(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const standby = useCallback(async (deviceId: string) => {
    setIsLoading(true);
    try {
      const response = await jarvisInstance.control.standby(deviceId);
      setLastResponse(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const restart = useCallback(async (deviceId: string) => {
    setIsLoading(true);
    try {
      const response = await jarvisInstance.control.restart(deviceId);
      setLastResponse(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getInfo = useCallback(async (deviceId: string) => {
    setIsLoading(true);
    try {
      const response = await jarvisInstance.control.getInfo(deviceId);
      setLastResponse(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    lastResponse,
    turnOn,
    turnOff,
    standby,
    restart,
    getInfo,
  };
}

export function useVoiceCommand() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [commandHistory, setCommandHistory] = useState<Array<{
    command: string;
    response: JarvisResponse;
    timestamp: number;
  }>>([]);

  const jarvisInstance = createJarvis();

  const processCommand = useCallback(async (text: string) => {
    setIsProcessing(true);
    try {
      const response = await jarvisInstance.voice.processCommand(text);
      
      const historyEntry = {
        command: text,
        response,
        timestamp: Date.now(),
      };
      
      setCommandHistory(prev => [historyEntry, ...prev]);
      
      return response;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const clearHistory = useCallback(() => {
    setCommandHistory([]);
  }, []);

  return {
    isProcessing,
    commandHistory,
    processCommand,
    clearHistory,
  };
}
