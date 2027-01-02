import { useState, useCallback } from "react";

export interface TauriNetworkInterface {
  name: string;
  address: string;
  prefix_len: number;
  subnet: string;
  gateway?: string;
  mac?: string;
  active: boolean;
}

export interface TauriDiscoveredDevice {
  ip: string;
  mac?: string;
  hostname?: string;
  manufacturer?: string;
  device_type: string;
  status: string;
  discovery_method: string;
  confidence: number;
  sources: string[];
  services: string[];
  is_new: boolean;
}

export interface TauriScanSummary {
  total_scanned: number;
  alive: number;
  new_devices: number;
  known_devices: number;
  unreachable: number;
}

export interface TauriScanResult {
  timestamp: string;
  duration_ms: number;
  interfaces: TauriNetworkInterface[];
  devices: TauriDiscoveredDevice[];
  errors: string[];
  summary: TauriScanSummary;
}

function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function invokeTauri<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri()) {
    throw new Error(`TAURI_UNAVAILABLE: ${command}`);
  }
  const tauri = (window as any).__TAURI_INTERNALS__;
  if (!tauri?.invoke) {
    throw new Error("TAURI_INVOKE_UNAVAILABLE");
  }
  return tauri.invoke(command, args || {});
}

export function useTauriNetwork() {
  const [isScanning, setIsScanning] = useState(false);
  const [lastResult, setLastResult] = useState<TauriScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isNative, setIsNative] = useState(isTauri());

  const getInterfaces = useCallback(async (): Promise<TauriNetworkInterface[]> => {
    try {
      return await invokeTauri<TauriNetworkInterface[]>("get_interfaces");
    } catch (e: any) {
      setError(e.message);
      return [];
    }
  }, []);

  const pingHost = useCallback(async (ip: string, timeoutMs: number = 1000): Promise<boolean> => {
    try {
      return await invokeTauri<boolean>("ping_host", { ip, timeout_ms: timeoutMs });
    } catch {
      return false;
    }
  }, []);

  const getArpCache = useCallback(async (): Promise<Array<[string, string]>> => {
    try {
      return await invokeTauri<Array<[string, string]>>("get_arp_cache");
    } catch {
      return [];
    }
  }, []);

  const resolveHostname = useCallback(async (ip: string): Promise<string | null> => {
    try {
      return await invokeTauri<string | null>("resolve_hostname", { ip, timeout_ms: 1000 });
    } catch {
      return null;
    }
  }, []);

  const detectServices = useCallback(async (ip: string): Promise<string[]> => {
    try {
      return await invokeTauri<string[]>("detect_services", { ip, timeout_ms: 300 });
    } catch {
      return [];
    }
  }, []);

  const sendWoL = useCallback(async (mac: string): Promise<boolean> => {
    try {
      return await invokeTauri<boolean>("send_wol", { mac });
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  }, []);

  const fullScan = useCallback(
    async (subnet: string, timeoutMs: number = 1000, knownMacs: string[] = [], knownIps: string[] = []): Promise<TauriScanResult | null> => {
      if (isScanning) return null;
      setIsScanning(true);
      setError(null);

      try {
        const result = await invokeTauri<TauriScanResult>("full_network_scan", {
          subnet,
          timeout_ms: timeoutMs,
          known_macs: knownMacs,
          known_ips: knownIps,
        });
        setLastResult(result);
        return result;
      } catch (e: any) {
        setError(e.message);
        return null;
      } finally {
        setIsScanning(false);
      }
    },
    [isScanning]
  );

  return {
    isNative,
    isScanning,
    lastResult,
    error,
    setError,
    getInterfaces,
    pingHost,
    getArpCache,
    resolveHostname,
    detectServices,
    sendWoL,
    fullScan,
  };
}
