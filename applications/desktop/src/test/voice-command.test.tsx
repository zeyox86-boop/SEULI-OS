import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import VoiceCommandInput from '../components/VoiceCommandInput';

describe('VoiceCommandInput', () => {
  it('should render input field', () => {
    render(<VoiceCommandInput />);
    
    const input = screen.getByPlaceholderText(/tapez une commande/i);
    expect(input).toBeInTheDocument();
  });

  it('should render microphone icon', () => {
    render(<VoiceCommandInput />);
    
    expect(screen.getByText('🎤')).toBeInTheDocument();
  });

  it('should render history button', () => {
    render(<VoiceCommandInput />);
    
    expect(screen.getByText('📋')).toBeInTheDocument();
  });

  it('should update input value when typing', () => {
    render(<VoiceCommandInput />);
    
    const input = screen.getByPlaceholderText(/tapez une commande/i);
    fireEvent.change(input, { target: { value: 'allume mon PC' } });
    
    expect(input).toHaveValue('allume mon PC');
  });

  it('should call onCommandProcessed when submitting', async () => {
    const onCommandProcessed = vi.fn();
    render(<VoiceCommandInput onCommandProcessed={onCommandProcessed} />);
    
    const input = screen.getByPlaceholderText(/tapez une commande/i);
    const submitBtn = screen.getByText('→');
    
    fireEvent.change(input, { target: { value: 'allume mon PC' } });
    fireEvent.click(submitBtn);
    
    await waitFor(() => {
      expect(onCommandProcessed).toHaveBeenCalled();
    });
  });

  it('should not submit empty command', () => {
    const onCommandProcessed = vi.fn();
    render(<VoiceCommandInput onCommandProcessed={onCommandProcessed} />);
    
    const submitBtn = screen.getByText('→');
    fireEvent.click(submitBtn);
    
    expect(onCommandProcessed).not.toHaveBeenCalled();
  });

  it('should disable submit when input is empty', () => {
    render(<VoiceCommandInput />);
    
    const submitBtn = screen.getByText('→');
    expect(submitBtn).toBeDisabled();
  });

  it('should enable submit when input has text', () => {
    render(<VoiceCommandInput />);
    
    const input = screen.getByPlaceholderText(/tapez une commande/i);
    fireEvent.change(input, { target: { value: 'test' } });
    
    const submitBtn = screen.getByText('→');
    expect(submitBtn).not.toBeDisabled();
  });

  it('should show history when clicking history button', () => {
    render(<VoiceCommandInput />);
    
    const historyBtn = screen.getByText('📋');
    fireEvent.click(historyBtn);
    
    expect(screen.getByText('Historique des commandes')).toBeInTheDocument();
  });

  it('should show empty history message when no commands', () => {
    render(<VoiceCommandInput />);
    
    const historyBtn = screen.getByText('📋');
    fireEvent.click(historyBtn);
    
    expect(screen.getByText('Aucune commande récente')).toBeInTheDocument();
  });
});
