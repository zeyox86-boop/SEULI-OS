import React, { useState, useEffect } from 'react';
import { useDeviceManager } from '../hooks/useDeviceManager';
import { CustomCommand, Scenario, ControlResult } from '../../../../jarvis/device-manager/src/types';
import './CustomCommands.css';

type Tab = 'commands' | 'scenarios' | 'create';

const CustomCommandsPage: React.FC = () => {
  const dm = useDeviceManager();
  const [activeTab, setActiveTab] = useState<Tab>('commands');
  const [commands, setCommands] = useState<CustomCommand[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ControlResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('⚡');
  const [formDeviceId, setFormDeviceId] = useState('');
  const [formAction, setFormAction] = useState('');
  const [formDescription, setFormDescription] = useState('');

  // Scenario form
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioIcon, setScenarioIcon] = useState('🎬');
  const [scenarioCommandIds, setScenarioCommandIds] = useState<string[]>([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = () => {
    setCommands(dm.getCustomCommands());
    setScenarios(dm.getScenarios());
  };

  const selectedDevice = dm.devices.find(d => d.id === formDeviceId);
  const availableActions = selectedDevice?.capabilities.filter(c => c.available) || [];

  const handleCreateCommand = async () => {
    if (!formName || !formDeviceId || !formAction) {
      setError('Nom, appareil et action sont requis');
      return;
    }
    setError(null);
    try {
      await dm.createCustomCommand({
        name: formName,
        icon: formIcon,
        deviceId: formDeviceId,
        capabilityAction: formAction,
        description: formDescription || undefined,
      });
      setFormName('');
      setFormDescription('');
      setFormAction('');
      loadAll();
      setActiveTab('commands');
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleExecuteCommand = async (cmd: CustomCommand) => {
    setExecutingId(cmd.id);
    setLastResult(null);
    try {
      const result = await dm.executeCustomCommand(cmd.id);
      setLastResult(result);
      loadAll();
    } catch (e: any) {
      setLastResult({
        success: false,
        deviceId: cmd.deviceId,
        action: cmd.capabilityAction,
        confirmed: false,
        message: e.message,
        error: 'EXECUTION_FAILED',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      });
    } finally {
      setExecutingId(null);
    }
  };

  const handleDeleteCommand = async (id: string) => {
    if (confirm('Supprimer cette commande ?')) {
      await dm.deleteCustomCommand(id);
      loadAll();
    }
  };

  const handleCreateScenario = async () => {
    if (!scenarioName || scenarioCommandIds.length === 0) {
      setError('Nom et au moins une commande sont requis');
      return;
    }
    setError(null);
    try {
      await dm.createScenario({
        name: scenarioName,
        icon: scenarioIcon,
        commands: scenarioCommandIds.map(id => ({ customCommandId: id })),
      });
      setScenarioName('');
      setScenarioCommandIds([]);
      loadAll();
      setActiveTab('scenarios');
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleExecuteScenario = async (scenario: Scenario) => {
    setExecutingId(scenario.id);
    setLastResult(null);
    try {
      const results = await dm.executeScenario(scenario.id);
      const final = results[results.length - 1];
      setLastResult(final);
      loadAll();
    } catch (e: any) {
      setLastResult({
        success: false,
        deviceId: '',
        action: 'scenario',
        confirmed: false,
        message: e.message,
        error: 'SCENARIO_FAILED',
        timestamp: new Date().toISOString(),
        adapterId: 'unknown',
      });
    } finally {
      setExecutingId(null);
    }
  };

  return (
    <div className="custom-commands-page">
      <div className="page-header">
        <h1>Commandes Personnalisées</h1>
        <p>Créez, exécutez et gérez vos commandes et scénarios</p>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'commands' ? 'active' : ''}`} onClick={() => setActiveTab('commands')}>
          ⚡ Commandes ({commands.length})
        </button>
        <button className={`tab ${activeTab === 'scenarios' ? 'active' : ''}`} onClick={() => setActiveTab('scenarios')}>
          🎬 Scénarios ({scenarios.length})
        </button>
        <button className={`tab ${activeTab === 'create' ? 'active' : ''}`} onClick={() => setActiveTab('create')}>
          ➕ Créer
        </button>
      </div>

      {error && (
        <div className="error-banner">⚠️ {error}</div>
      )}

      {lastResult && (
        <div className={`result-banner ${lastResult.success ? 'success' : 'error'}`}>
          <span>{lastResult.confirmed ? '✅' : '⚠️'}</span>
          <span>{lastResult.message}</span>
          {!lastResult.confirmed && <span className="not-confirmed">(résultat non confirmé)</span>}
        </div>
      )}

      {activeTab === 'commands' && (
        <div className="commands-list">
          {commands.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">⚡</span>
              <p>Aucune commande personnalisée</p>
              <p className="hint">Créez votre première commande dans l'onglet "Créer"</p>
            </div>
          ) : (
            <div className="command-grid">
              {commands.map(cmd => {
                const device = dm.devices.find(d => d.id === cmd.deviceId);
                return (
                  <div key={cmd.id} className="command-card">
                    <div className="command-header">
                      <span className="command-icon">{cmd.icon}</span>
                      <div className="command-info">
                        <h3>{cmd.name}</h3>
                        <span className="command-target">{device?.customName || 'Appareil inconnu'} → {cmd.capabilityAction}</span>
                      </div>
                    </div>
                    {cmd.description && <p className="command-description">{cmd.description}</p>}
                    <div className="command-meta">
                      <span>Utilisée {cmd.usageCount}x</span>
                      {cmd.lastUsed && <span>Dernière: {new Date(cmd.lastUsed).toLocaleDateString('fr-FR')}</span>}
                    </div>
                    <div className="command-actions">
                      <button
                        className="btn-execute"
                        onClick={() => handleExecuteCommand(cmd)}
                        disabled={executingId === cmd.id}
                      >
                        {executingId === cmd.id ? '⏳' : '▶ Exécuter'}
                      </button>
                      <button className="btn-delete" onClick={() => handleDeleteCommand(cmd.id)}>
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'scenarios' && (
        <div className="scenarios-list">
          {scenarios.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🎬</span>
              <p>Aucun scénario</p>
            </div>
          ) : (
            <div className="scenario-grid">
              {scenarios.map(scenario => (
                <div key={scenario.id} className={`scenario-card ${!scenario.enabled ? 'disabled' : ''}`}>
                  <div className="scenario-header">
                    <span className="scenario-icon">{scenario.icon}</span>
                    <div className="scenario-info">
                      <h3>{scenario.name}</h3>
                      <span>{scenario.commands.length} commande(s)</span>
                    </div>
                  </div>
                  {scenario.description && <p className="scenario-description">{scenario.description}</p>}
                  <div className="scenario-actions">
                    <button
                      className="btn-execute"
                      onClick={() => handleExecuteScenario(scenario)}
                      disabled={executingId === scenario.id || !scenario.enabled}
                    >
                      {executingId === scenario.id ? '⏳' : '▶ Exécuter'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'create' && (
        <div className="create-form">
          <h2>Nouvelle commande</h2>
          <div className="form-grid">
            <div className="form-group">
              <label>Nom *</label>
              <input
                type="text"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="Allumer mon PC"
              />
            </div>
            <div className="form-group">
              <label>Icône</label>
              <input
                type="text"
                value={formIcon}
                onChange={e => setFormIcon(e.target.value)}
                placeholder="⚡"
              />
            </div>
            <div className="form-group">
              <label>Appareil *</label>
              <select
                value={formDeviceId}
                onChange={e => { setFormDeviceId(e.target.value); setFormAction(''); }}
              >
                <option value="">— Choisir un appareil —</option>
                {dm.devices.map(d => (
                  <option key={d.id} value={d.id}>{d.customName} ({d.adapterId})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Capacité *</label>
              <select
                value={formAction}
                onChange={e => setFormAction(e.target.value)}
                disabled={!selectedDevice}
              >
                <option value="">— Choisir une capacité —</option>
                {availableActions.map(cap => (
                  <option key={cap.action} value={cap.action}>
                    {cap.label}{cap.requiresConfirmation ? ' ⚠️' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group full-width">
              <label>Description</label>
              <input
                type="text"
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Description optionnelle"
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-primary" onClick={handleCreateCommand} disabled={!formName || !formDeviceId || !formAction}>
              ✓ Créer la commande
            </button>
          </div>

          <hr className="section-divider" />

          <h2>Nouveau scénario</h2>
          <div className="form-grid">
            <div className="form-group">
              <label>Nom *</label>
              <input
                type="text"
                value={scenarioName}
                onChange={e => setScenarioName(e.target.value)}
                placeholder="Scénario cinéma"
              />
            </div>
            <div className="form-group">
              <label>Icône</label>
              <input
                type="text"
                value={scenarioIcon}
                onChange={e => setScenarioIcon(e.target.value)}
                placeholder="🎬"
              />
            </div>
            <div className="form-group full-width">
              <label>Commandes du scénario</label>
              <div className="command-selector">
                {commands.map(cmd => {
                  const device = dm.devices.find(d => d.id === cmd.deviceId);
                  const selected = scenarioCommandIds.includes(cmd.id);
                  return (
                    <button
                      key={cmd.id}
                      className={`command-chip ${selected ? 'selected' : ''}`}
                      onClick={() => {
                        setScenarioCommandIds(prev =>
                          selected ? prev.filter(id => id !== cmd.id) : [...prev, cmd.id]
                        );
                      }}
                    >
                      {cmd.icon} {cmd.name} ({device?.customName || '?'})
                    </button>
                  );
                })}
                {commands.length === 0 && <span className="hint">Créez d'abord des commandes</span>}
              </div>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-primary" onClick={handleCreateScenario} disabled={!scenarioName || scenarioCommandIds.length === 0}>
              ✓ Créer le scénario
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomCommandsPage;
