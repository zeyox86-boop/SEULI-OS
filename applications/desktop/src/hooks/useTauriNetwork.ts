/**
 * SEULI OS JARVIS — Hook pour les commandes réseau Tauri natives
 *
 * Fournit un accès aux fonctions de scan réseau du backend Rust/Tauri.
 * Si l'application ne tourne pas dans Tauri (ex: navigateur de dev),
 * les fonctions retournent un fallback simulé.
 */

import { useState, useCallback } from "react";

// Types en miroir du backend Rust
export interface TauriNetworkInterface {
  name: string;
  address: string;
  subnet: string;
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
}

export interface TauriScanResult {
  timestamp: string;
  duration_ms: number;
  interfaces: TauriNetworkInterface[];
  devices: TauriDiscoveredDevice[];
  errors: string[];
}

// Vérifier si on est dans Tauri
function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

// Appel générique à une commande Tauri
async function invokeTauri<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri()) {
    throw new Error(`TAURI_UNAVAILABLE: Commande "${command}" non disponible en mode navigateur`);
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

// ═══════════════════════════════════════════════════════════
// Hook principal
// ═══════════════════════════════════════════════════════════

export function useTauriNetwork() {
  const [isScanning, setIsScanning] = useState(false);
  const [lastResult, setLastResult] = useState<TauriScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isNative, setIsNative] = useState(isTauri());

  const getInterfaces = useCallback(async (): Promise<TauriNetworkInterface[]> => {
    try {
      const result = await invokeTauri<TauriNetworkInterface[]>("get_interfaces");
      return result;
    } catch (e: any) {
      setError(e.message || String(e));
      return [];
    }
  }, []);

  const scanSubnet = useCallback(
    async (subnet: string, timeoutMs: number = 1000): Promise<TauriDiscoveredDevice[]> => {
      try {
        const result = await invokeTauri<TauriDiscoveredDevice[]>("scan_subnet", {
          subnet,
          timeout_ms: timeoutMs,
        });
        return result;
      } catch (e: any) {
        setError(e.message || String(e));
        return [];
      }
    },
    []
  );

  const getArpCache = useCallback(async (): Promise<Record<string, string>> => {
    try {
      const result = await invokeTauri<Record<string, string>>("get_arp_cache");
      return result;
    } catch (e: any) {
      setError(e.message || String(e));
      return {};
    }
  }, []);

  const discoverMdns = useCallback(
    async (timeoutSecs: number = 3): Promise<TauriDiscoveredDevice[]> => {
      try {
        const result = await invokeTauri<TauriDiscoveredDevice[]>("discover_mdns", {
          timeout_secs: timeoutSecs,
        });
        return result;
      } catch (e: any) {
        setError(e.message || String(e));
        return [];
      }
    },
    []
  );

  const discoverSsdp = useCallback(
    async (timeoutSecs: number = 3): Promise<TauriDiscoveredDevice[]> => {
      try {
        const result = await invokeTauri<TauriDiscoveredDevice[]>("discover_ssdp", {
          timeout_secs: timeoutSecs,
        });
        return result;
      } catch (e: any) {
        setError(e.message || String(e));
        return [];
      }
    },
    []
  );

  const fullScan = useCallback(
    async (options?: { pingTimeout?: number; mdnsTimeout?: number; ssdpTimeout?: number }) => {
      if (isScanning) {
        throw new Error("Scan déjà en cours");
      }

      setIsScanning(true);
      setError(null);

      try {
        const result = await invokeTauri<TauriScanResult>("full_network_scan", {
          ping_timeout_ms: options?.pingTimeout ?? 1000,
          mdns_timeout_secs: options?.mdnsTimeout ?? 3,
          ssdp_timeout_secs: options?.ssdpTimeout ?? 3,
        });

        setLastResult(result);
        return result;
      } catch (e: any) {
        setError(e.message || String(e));
        throw e;
      } finally {
        setIsScanning(false);
      }
    },
    [isScanning]
  );

  const identifyByMac = useCallback(async (mac: string): Promise<{ manufacturer: string; types: string }> => {
    try {
      const result = await invokeTauri<{ manufacturer: string; types: string }>("identify_by_mac", { mac });
      return result;
    } catch (e: any) {
      setError(e.message || String(e));
      return { manufacturer: "Unknown", types: "unknown" };
    }
  }, []);

  return {
    isNative,
    isScanning,
    lastResult,
    error,
    setError,
    getInterfaces,
    scanSubnet,
    getArpCache,
    discoverMdns,
    discoverSsdp,
    fullScan,
    identifyByMac,
  };
}
