import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import DeviceCard from '../components/DeviceCard';
import { Device } from '@jarvis-core/types';

// Mock device for testing
const createMockDevice = (overrides: Partial<Device> = {}): Device => ({
  id: 'test-device-001',
  name: 'Test PC',
  manufacturer: 'Test Manufacturer',
  model: 'Test Model',
  category: 'computer',
  status: 'off',
  connection: 'local_network',
  capabilities: {
    status: true,
    wake: true,
    shutdown: true,
    restart: true,
    standby: true,
  },
  authorized: true,
  lastSeen: new Date().toISOString(),
  ...overrides,
});

describe('DeviceCard', () => {
  it('should render device name', () => {
    const device = createMockDevice({ name: 'Mon PC de Test' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Mon PC de Test')).toBeInTheDocument();
  });

  it('should render device category icon', () => {
    const device = createMockDevice({ category: 'computer' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('💻')).toBeInTheDocument();
  });

  it('should render different icons for different categories', () => {
    const tvDevice = createMockDevice({ category: 'television' });
    render(<DeviceCard device={tvDevice} />);
    expect(screen.getByText('📺')).toBeInTheDocument();
  });

  it('should display device status', () => {
    const device = createMockDevice({ status: 'on' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Allumé')).toBeInTheDocument();
  });

  it('should display off status correctly', () => {
    const device = createMockDevice({ status: 'off' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Éteint')).toBeInTheDocument();
  });

  it('should display standby status correctly', () => {
    const device = createMockDevice({ status: 'standby' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('En veille')).toBeInTheDocument();
  });

  it('should render action buttons based on capabilities', () => {
    const device = createMockDevice({
      capabilities: {
        status: true,
        wake: true,
        shutdown: true,
        restart: true,
        standby: true,
      },
    });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Allumer')).toBeInTheDocument();
    expect(screen.getByText('Éteindre')).toBeInTheDocument();
    expect(screen.getByText('Veille')).toBeInTheDocument();
    expect(screen.getByText('Redémarrer')).toBeInTheDocument();
  });

  it('should hide unsupported actions', () => {
    const device = createMockDevice({
      capabilities: {
        status: true,
        wake: true,
        shutdown: true,
        restart: false,
        standby: false,
      },
    });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Allumer')).toBeInTheDocument();
    expect(screen.getByText('Éteindre')).toBeInTheDocument();
    expect(screen.queryByText('Veille')).not.toBeInTheDocument();
    expect(screen.queryByText('Redémarrer')).not.toBeInTheDocument();
  });

  it('should display manufacturer and model', () => {
    const device = createMockDevice({
      manufacturer: 'Microsoft',
      model: 'Surface Pro',
    });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('Microsoft')).toBeInTheDocument();
    expect(screen.getByText('Surface Pro')).toBeInTheDocument();
  });

  it('should display connection type', () => {
    const device = createMockDevice({ connection: 'wifi' });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('wifi')).toBeInTheDocument();
  });

  it('should show unauthorized indicator', () => {
    const device = createMockDevice({ authorized: false });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });

  it('should not show unauthorized indicator when authorized', () => {
    const device = createMockDevice({ authorized: true });
    render(<DeviceCard device={device} />);
    
    expect(screen.queryByText('⚠️')).not.toBeInTheDocument();
  });

  it('should display capabilities as tags', () => {
    const device = createMockDevice({
      capabilities: {
        status: true,
        wake: true,
        shutdown: true,
        volume: true,
      },
    });
    render(<DeviceCard device={device} />);
    
    expect(screen.getByText('status')).toBeInTheDocument();
    expect(screen.getByText('wake')).toBeInTheDocument();
    expect(screen.getByText('shutdown')).toBeInTheDocument();
    expect(screen.getByText('volume')).toBeInTheDocument();
  });
});
