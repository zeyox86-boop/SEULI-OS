import React, { useState, useEffect } from 'react';
import { useTauriNetwork } from '../hooks/useTauriNetwork';
import './NetworkDiagnostics.css';

interface DiagnosticResult {
  name: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'unsupported';
  message: string;
  details?: Record<string, string>;
}

const NetworkDiagnostics: React.FC = () => {
  const {
    isNative,
    getInterfaces,
    pingHost,
    getArpCache,
    resolveHostname,
    detectServices,
    sendWoL,
    fullScan,
    error,
  } = useTauriNetwork();

  const [diagnostics, setDiagnostics] = useState<DiagnosticResult[]>([
    { name: 'Backend Tauri', status: 'pending', message: 'En attente...' },
    { name: 'Interfaces réseau', status: 'pending', message: 'En attente...' },
    { name: 'Ping ICMP', status: 'pending', message: 'En attente...' },
    { name: 'Cache ARP', status: 'pending', message: 'En attente...' },
    { name: 'Résolution DNS inverse', status: 'pending', message: 'En attente...' },
    { name: 'Détection services TCP', status: 'pending', message: 'En attente...' },
    { name: 'Wake-on-LAN', status: 'pending', message: 'En attente...' },
    { name: 'Scan complet', status: 'pending', message: 'En attente...' },
  ]);

  const [networkInfo, setNetworkInfo] = useState<{
    ip?: string;
    subnet?: string;
    mac?: string;
    gateway?: string;
  }>({});

  const [runningAll, setRunningAll] = useState(false);

  const updateDiagnostic = (index: number, result: Partial<DiagnosticResult>) => {
    setDiagnostics(prev => {
      const next = [...prev];
      next[index] = { ...next[index], ...result };
      return next;
    });
  };

  const runAll = async () => {
    setRunningAll(true);
    const newDiagnostics: DiagnosticResult[] = diagnostics.map(d => ({ ...d, status: 'pending' as const, message: 'En attente...' }));
    setDiagnostics(newDiagnostics);

    // 1. Backend Tauri
    updateDiagnostic(0, { status: 'running', message: 'Vérification...' });
    if (!isNative) {
      updateDiagnostic(0, { status: 'error', message: 'Backend Tauri non disponible. Mode navigateur détecté.' });
      setRunningAll(false);
      return;
    }
    updateDiagnostic(0, { status: 'success', message: 'Backend Tauri actif et répondant.' });

    // 2. Interfaces réseau
    updateDiagnostic(1, { status: 'running', message: 'Récupération des interfaces...' });
    try {
      const interfaces = await getInterfaces();
      if (interfaces.length === 0) {
        updateDiagnostic(1, { status: 'error', message: 'Aucune interface réseau détectée.' });
      } else {
        const primary = interfaces[0];
        setNetworkInfo({ ip: primary.address, subnet: primary.subnet, mac: primary.mac });
        updateDiagnostic(1, {
          status: 'success',
          message: `${interfaces.length} interface(s) détectée(s).`,
          details: {
            'Interface': primary.name,
            'Adresse IP': primary.address,
            'Sous-réseau': primary.subnet,
            'MAC': primary.mac || 'Non disponible',
          },
        });
      }
    } catch (e: any) {
      updateDiagnostic(1, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 3. Ping ICMP
    updateDiagnostic(2, { status: 'running', message: 'Test ping sur 127.0.0.1...' });
    try {
      const result = await pingHost('127.0.0.1', 2000);
      updateDiagnostic(2, {
        status: result ? 'success' : 'error',
        message: result ? 'Ping local réussi.' : 'Ping local échoué.',
      });
    } catch (e: any) {
      updateDiagnostic(2, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 4. Cache ARP
    updateDiagnostic(3, { status: 'running', message: 'Lecture du cache ARP...' });
    try {
      const entries = await getArpCache();
      updateDiagnostic(3, {
        status: 'success',
        message: `${entries.length} entrée(s) ARP lue(s).`,
        details: entries.length > 0 ? {
          'Première entrée': `${entries[0][0]} → ${entries[0][1]}`,
          'Total': entries.length.toString(),
        } : undefined,
      });
    } catch (e: any) {
      updateDiagnostic(3, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 5. DNS inverse
    updateDiagnostic(4, { status: 'running', message: 'Test résolution DNS...' });
    try {
      const hostname = await resolveHostname('127.0.0.1');
      updateDiagnostic(4, {
        status: 'success',
        message: hostname ? `Hostname résolu: ${hostname}` : 'Résolution DNS fonctionnelle (localhost sans hostname).',
      });
    } catch (e: any) {
      updateDiagnostic(4, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 6. Services TCP
    updateDiagnostic(5, { status: 'running', message: 'Scan des ports TCP...' });
    try {
      const services = await detectServices('127.0.0.1');
      updateDiagnostic(5, {
        status: 'success',
        message: `${services.length} service(s) détecté(s) sur localhost.`,
        details: services.length > 0 ? { 'Services': services.join(', ') } : { 'Services': 'Aucun' },
      });
    } catch (e: any) {
      updateDiagnostic(5, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 7. Wake-on-LAN (test de CONSTRUCTION du paquet, PAS de réveil)
    updateDiagnostic(6, { status: 'running', message: 'Test construction paquet WoL...' });
    try {
      const result = await sendWoL('00:00:00:00:00:00');
      updateDiagnostic(6, {
        status: result ? 'success' : 'error',
        message: result 
          ? 'Fonction WoL disponible (paquet construit). Ceci NE teste PAS le réveil d\'un appareil.' 
          : 'Fonction WoL indisponible.',
        details: result ? {
          'Note': 'Ce test vérifie uniquement que la fonction est callable',
          'Réveil réel': 'Nécessite un appareil cible avec WoL activé',
        } : undefined,
      });
    } catch (e: any) {
      updateDiagnostic(6, { status: 'error', message: `Erreur: ${e.message}` });
    }

    // 8. Scan complet (seulement si on a un sous-réseau)
    updateDiagnostic(7, { status: 'running', message: 'Test scan complet...' });
    if (networkInfo.subnet) {
      try {
        const scanResult = await fullScan(networkInfo.subnet, 500);
        if (scanResult) {
          updateDiagnostic(7, {
            status: 'success',
            message: `Scan terminé: ${scanResult.summary.alive} appareil(s) trouvé(s) en ${scanResult.duration_ms}ms.`,
            details: {
              'Détectés': scanResult.summary.alive.toString(),
              'Nouveaux': scanResult.summary.new_devices.toString(),
              'Connus': scanResult.summary.known_devices.toString(),
              'Durée': `${scanResult.duration_ms}ms`,
            },
          });
        } else {
          updateDiagnostic(7, { status: 'error', message: 'Scan retourné null.' });
        }
      } catch (e: any) {
        updateDiagnostic(7, { status: 'error', message: `Erreur: ${e.message}` });
      }
    } else {
      updateDiagnostic(7, { status: 'unsupported', message: 'Aucun sous-réseau détecté pour le scan.' });
    }

    setRunningAll(false);
  };

  const getStatusIcon = (status: DiagnosticResult['status']) => {
    switch (status) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'running': return '⏳';
      case 'unsupported': return '⚠️';
      default: return '⬜';
    }
  };

  const getStatusClass = (status: DiagnosticResult['status']) => {
    switch (status) {
      case 'success': return 'status-success';
      case 'error': return 'status-error';
      case 'running': return 'status-running';
      case 'unsupported': return 'status-unsupported';
      default: return 'status-pending';
    }
  };

  return (
    <div className="network-diagnostics">
      <div className="page-header">
        <h1>Diagnostic Réseau</h1>
        <p>Vérifiez le fonctionnement de toutes les commandes réseau</p>
      </div>

      <div className="diag-controls">
        <button
          className="btn-run-all"
          onClick={runAll}
          disabled={runningAll}
        >
          {runningAll ? '⏳ Diagnostic en cours...' : '🔍 Lancer le diagnostic complet'}
        </button>
        {!isNative && (
          <div className="warning-banner">
            ⚠️ Mode navigateur détecté. Le diagnostic complet nécessite l'application desktop Tauri.
          </div>
        )}
      </div>

      {networkInfo.ip && (
        <div className="network-info-card">
          <h3>Informations réseau</h3>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Adresse IP</span>
              <span className="info-value mono">{networkInfo.ip}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Sous-réseau</span>
              <span className="info-value mono">{networkInfo.subnet || 'Inconnu'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">MAC</span>
              <span className="info-value mono">{networkInfo.mac || 'Non disponible'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Passerelle</span>
              <span className="info-value mono">{networkInfo.gateway || 'Non détectée'}</span>
            </div>
          </div>
        </div>
      )}

      <div className="diagnostics-list">
        {diagnostics.map((diag, idx) => (
          <div key={idx} className={`diagnostic-item ${getStatusClass(diag.status)}`}>
            <div className="diag-header">
              <span className="diag-icon">{getStatusIcon(diag.status)}</span>
              <span className="diag-name">{diag.name}</span>
              <span className={`diag-status ${getStatusClass(diag.status)}`}>
                {diag.status}
              </span>
            </div>
            <div className="diag-message">{diag.message}</div>
            {diag.details && (
              <div className="diag-details">
                {Object.entries(diag.details).map(([key, value]) => (
                  <div key={key} className="detail-row">
                    <span className="detail-label">{key}:</span>
                    <span className="detail-value">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="error-banner">
          ⚠️ Erreur globale: {error}
        </div>
      )}

      <div className="diag-footer">
        <h3>Interprétation des résultats</h3>
        <div className="legend">
          <div className="legend-item"><span>✅</span> Commande fonctionnelle</div>
          <div className="legend-item"><span>❌</span> Commande en erreur</div>
          <div className="legend-item"><span>⏳</span> En cours de test</div>
          <div className="legend-item"><span>⚠️</span> Non supporté dans cet environnement</div>
          <div className="legend-item"><span>⬜</span> En attente</div>
        </div>
      </div>
    </div>
  );
};

export default NetworkDiagnostics;
