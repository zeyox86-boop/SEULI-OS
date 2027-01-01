import React, { useState, useRef, useEffect } from 'react';
import { useVoiceCommand } from '../hooks/useJarvis';
import './VoiceCommandInput.css';

interface VoiceCommandInputProps {
  onCommandProcessed?: (command: string, response: any) => void;
}

const VoiceCommandInput: React.FC<VoiceCommandInputProps> = ({ onCommandProcessed }) => {
  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { isProcessing, commandHistory, processCommand, clearHistory } = useVoiceCommand();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!input.trim() || isProcessing) return;

    const command = input.trim();
    setInput('');
    
    const response = await processCommand(command);
    onCommandProcessed?.(command, response);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleHistoryClick = (historyItem: { command: string; response: any }) => {
    setInput(historyItem.command);
    setShowHistory(false);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="voice-command-container">
      <div className="voice-input-wrapper">
        <div className="voice-input-icon">
          {isProcessing ? (
            <span className="processing-indicator">⚡</span>
          ) : (
            <span>🎤</span>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="voice-input-form">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tapez une commande... (ex: 'allume mon PC', 'éteins tout')"
            className="voice-input"
            disabled={isProcessing}
          />
          <button 
            type="submit" 
            className="voice-submit-btn"
            disabled={!input.trim() || isProcessing}
          >
            {isProcessing ? '...' : '→'}
          </button>
        </form>

        <button 
          className="history-toggle-btn"
          onClick={() => setShowHistory(!showHistory)}
          title="Historique des commandes"
        >
          📋
        </button>
      </div>

      {showHistory && (
        <div className="command-history">
          <div className="history-header">
            <h3>Historique des commandes</h3>
            {commandHistory.length > 0 && (
              <button className="clear-history-btn" onClick={clearHistory}>
                Effacer
              </button>
            )}
          </div>
          
          {commandHistory.length === 0 ? (
            <div className="history-empty">
              Aucune commande récente
            </div>
          ) : (
            <div className="history-list">
              {commandHistory.map((item, index) => (
                <div 
                  key={index} 
                  className="history-item"
                  onClick={() => handleHistoryClick(item)}
                >
                  <div className="history-item-header">
                    <span className="history-command">{item.command}</span>
                    <span className="history-time">{formatTime(item.timestamp)}</span>
                  </div>
                  <div className={`history-response ${item.response.success ? 'success' : 'error'}`}>
                    {item.response.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VoiceCommandInput;
