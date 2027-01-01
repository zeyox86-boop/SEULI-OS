import { useState, useCallback } from "react";

// Types en miroir du backend Rust
export interface TauriNetworkInterface {
  name: string;
  address: string;
  subnet: string;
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
}

export interface TauriScanResult {
  timestamp: string;
  duration_ms: number;
  interfaces: TauriNetworkInterface[];
  devices: TauriDiscoveredDevice[];
  errors: string[];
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

  return (tauri.invoke as (command: string, args?: Record<string, unknown>) => Promise<T>)(
    command,
    args || {}
  );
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
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  }, []);

  const getArpCache = useCallback(async (): Promise<Array<[string, string]>> => {
    try {
      return await invokeTauri<Array<[string, string]>>("get_arp_cache");
    } catch (e: any) {
      setError(e.message);
      return [];
    }
  }, []);

  const fullScan = useCallback(
    async (subnet: string, timeoutMs: number = 1000) => {
      if (isScanning) throw new Error("Scan déjà en cours");
      setIsScanning(true);
      setError(null);

      try {
        const start = Date.now();
        const interfaces = await getInterfaces();
        const arpCache = await getArpCache();

        // Scanner le sous-réseau en parallèle
        const baseIp = subnet.split('.').slice(0, 3).join('.');
        const pingPromises = [];

        for (let i = 1; i <= 254; i++) {
          const ip = `${baseIp}.${i}`;
          pingPromises.push(
            pingHost(ip, timeoutMs).then(alive => ({ ip, alive }))
          );
        }

        const results = await Promise.all(pingPromises);
        const devices = results
          .filter(r => r.alive)
          .map(r => {
            const macEntry = arpCache.find(([ip]) => ip === r.ip);
            return {
              ip: r.ip,
              mac: macEntry?.[1] || undefined,
              hostname: undefined,
              manufacturer: undefined,
              device_type: "unknown",
              status: "online",
              discovery_method: "ping",
              confidence: macEntry ? 85 : 80,
              sources: macEntry ? ["ping", "arp"] : ["ping"],
              services: [],
            };
          });

        const result: TauriScanResult = {
          timestamp: new Date().toISOString(),
          duration_ms: Date.now() - start,
          interfaces,
          devices,
          errors: [],
        };

        setLastResult(result);
        return result;
      } catch (e: any) {
        setError(e.message);
        throw e;
      } finally {
        setIsScanning(false);
      }
    },
    [isScanning, getInterfaces, getArpCache, pingHost]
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
    fullScan,
  };
}
