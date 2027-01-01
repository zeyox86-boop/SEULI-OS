import React, { useState } from 'react';
import VoiceCommandInput from '../components/VoiceCommandInput';
import { JarvisResponse } from '@jarvis-core/types';
import './JarvisAssistant.css';

interface CommandEntry {
  command: string;
  response: JarvisResponse;
  timestamp: number;
}

const JarvisAssistant: React.FC = () => {
  const [commandLog, setCommandLog] = useState<CommandEntry[]>([]);

  const handleCommandProcessed = (command: string, response: JarvisResponse) => {
    const entry: CommandEntry = {
      command,
      response,
      timestamp: Date.now(),
    };
    setCommandLog(prev => [entry, ...prev]);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="jarvis-assistant-page">
      <div className="jarvis-header">
        <div className="jarvis-avatar">
          <div className="avatar-ring">
            <div className="avatar-core">JARVIS</div>
          </div>
        </div>
        <div className="jarvis-title">
          <h1>Assistant JARVIS</h1>
          <p>Contrôlez vos appareils par la voix ou le texte</p>
        </div>
      </div>

      <div className="jarvis-quick-commands">
        <h3>Commandes rapides</h3>
        <div className="quick-commands-grid">
          <button className="quick-cmd" data-cmd="allume mon PC">
            💡 Allumer le PC
          </button>
          <button className="quick-cmd" data-cmd="éteins tout">
            🔌 Éteindre tout
          </button>
          <button className="quick-cmd" data-cmd="mes appareils">
            📋 Mes appareils
          </button>
          <button className="quick-cmd" data-cmd="aide">
            ❓ Aide
          </button>
        </div>
      </div>

      <div className="jarvis-command-area">
        <VoiceCommandInput onCommandProcessed={handleCommandProcessed} />
      </div>

      {commandLog.length > 0 && (
        <div className="jarvis-conversation">
          <h3>Conversation</h3>
          <div className="conversation-log">
            {commandLog.map((entry, index) => (
              <div key={index} className="conversation-entry">
                <div className="conversation-user">
                  <span className="conversation-label">Vous</span>
                  <span className="conversation-time">{formatTime(entry.timestamp)}</span>
                </div>
                <div className="conversation-message user-message">
                  {entry.command}
                </div>
                
                <div className="conversation-jarvis">
                  <span className="conversation-label">JARVIS</span>
                </div>
                <div className={`conversation-message jarvis-message ${entry.response.success ? 'success' : 'error'}`}>
                  {entry.response.text}
                  {!entry.response.success && entry.response.error && (
                    <span className="error-code"> [{entry.response.error}]</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="jarvis-info">
        <div className="info-card">
          <h4>🎤 Commandes vocales</h4>
          <p>La reconnaissance vocale sera disponible dans une prochaine mise à jour. Pour le moment, utilisez le champ de texte.</p>
        </div>
        <div className="info-card">
          <h4>💬 Commandes disponibles</h4>
          <ul>
            <li><code>allume [appareil]</code> — Allumer un appareil</li>
            <li><code>éteins [appareil]</code> — Éteindre un appareil</li>
            <li><code>mets [appareil] en veille</code> — Mettre en veille</li>
            <li><code>redémarre [appareil]</code> — Redémarrer</li>
            <li><code>état de [appareil]</code> — Vérifier le statut</li>
            <li><code>mes appareils</code> — Liste des appareils</li>
            <li><code>éteins tout</code> — Éteindre tous les appareils</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default JarvisAssistant;
