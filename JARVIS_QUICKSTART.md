# SEULI OS JARVIS — Guide de démarrage rapide

## Installation

```bash
# Cloner le dépôt
git clone https://github.com/zeyox86-boop/SEULI-OS.git
cd SEULI-OS

# Installer les dépendances JARVIS Core
cd jarvis/core
npm install

# Exécuter les tests
npm test

# Builder
npm run build
```

## Utilisation de base

### 1. Créer une instance JARVIS

```typescript
import { createJarvis } from './jarvis/core';

const jarvis = createJarvis();
```

### 2. Ajouter des appareils

```typescript
// Ajouter un PC
jarvis.catalog.addDevice({
  id: 'pc-001',
  name: 'Mon PC',
  manufacturer: 'Microsoft',
  model: 'Windows 11 PC',
  category: 'computer',
  status: 'off',
  connection: 'local_network',
  capabilities: {
    wake: true,
    shutdown: true,
    restart: true,
    status: true,
  },
  authorized: true,
  lastSeen: new Date().toISOString(),
});

// Ajouter une télévision
jarvis.catalog.addDevice({
  id: 'tv-001',
  name: 'Télévision',
  manufacturer: 'Samsung',
  model: 'Smart TV',
  category: 'television',
  status: 'on',
  connection: 'local_network',
  capabilities: {
    shutdown: true,
    volume: true,
    status: true,
  },
  authorized: true,
  lastSeen: new Date().toISOString(),
});

// Ajouter des lampes
jarvis.catalog.addDevice({
  id: 'light-001',
  name: 'Lampes Salon',
  manufacturer: 'Philips',
  model: 'Hue',
  category: 'light',
  status: 'on',
  connection: 'local_network',
  capabilities: {
    shutdown: true,
    brightness: true,
    color: true,
    status: true,
  },
  authorized: true,
  lastSeen: new Date().toISOString(),
});
```

### 3. Utiliser les commandes vocales

```typescript
// Allumer le PC
const result1 = await jarvis.voice.processCommand('allume mon PC');
console.log(result1.text); // "Mon PC allumé"

// Éteindre la télévision
const result2 = await jarvis.voice.processCommand('éteins la télévision');
console.log(result2.text); // "Télévision éteinte"

// Voir tous les appareils
const result3 = await jarvis.voice.processCommand('mes appareils');
console.log(result3.text);
// "Vous avez 3 appareils:
//  Allumés (2):
//    • Télévision
//    • Lampes Salon
//  Éteints (1):
//    • Mon PC"

// Éteindre tout
const result4 = await jarvis.voice.processCommand('éteins tout');
console.log(result4.text); // "Télévision éteinte; Lampes Salon éteintes"

// Demander de l'aide
const result5 = await jarvis.voice.processCommand('aide');
console.log(result5.text);
// "Commandes disponibles:
//   • allume [appareil] - Allumer un appareil
//   • éteins [appareil] - Éteindre un appareil
//   ..."
```

### 4. Contrôle direct

```typescript
// Allumer un appareil spécifique
await jarvis.control.turnOn('pc-001');

// Éteindre un appareil
await jarvis.control.turnOff('tv-001');

// Mettre en veille
await jarvis.control.standby('light-001');

// Obtenir les informations
const info = await jarvis.control.getInfo('pc-001');
console.log(info.text);
// "Nom: Mon PC
//  Fabricant: Microsoft
//  Modèle: Windows 11 PC
//  Catégorie: computer
//  Statut: on
//  Connexion: local_network
//  Capacités: status, wake, shutdown, restart"
```

### 5. Organisation par pièces

```typescript
// Assigner des appareils à des pièces
jarvis.catalog.assignDeviceToRoom('pc-001', 'bureau');
jarvis.catalog.assignDeviceToRoom('tv-001', 'salon');
jarvis.catalog.assignDeviceToRoom('light-001', 'salon');

// Obtenir les appareils d'une pièce
const salonDevices = jarvis.catalog.getDevicesByRoom('salon');
console.log(salonDevices.map(d => d.name)); // ["Télévision", "Lampes Salon"]
```

### 6. Export et Import

```typescript
// Exporter le catalogue
const data = jarvis.catalog.export();
console.log(data.devices); // Liste des appareils
console.log(data.rooms);   // Organisation par pièces

// Importer dans une nouvelle instance
const newJarvis = createJarvis();
newJarvis.catalog.import({
  devices: data.devices,
  rooms: Array.from(data.rooms.entries()),
});
```

## Commandes vocales disponibles

### Alimentation
- `allume [appareil]` - Allumer un appareil
- `éteins [appareil]` - Éteindre un appareil
- `mets [appareil] en veille` - Mettre en veille
- `redémarre [appareil]` - Redémarrer
- `éteins tout` - Éteindre tous les appareils

### Information
- `état de [appareil]` - Vérifier le statut
- `mes appareils` - Liste des appareils

### Aide
- `aide` - Afficher les commandes disponibles

## Exemples concrets

### Scénario : Mode Cinéma

```typescript
// Éteindre les lumières
await jarvis.voice.processCommand('éteins les lampes salon');

// Allumer la télévision (si compatible)
await jarvis.voice.processCommand('allume la télévision');

// Vérifier l'état
const status = await jarvis.voice.processCommand('mes appareils');
```

### Scénario : Extinction nocturne

```typescript
// Éteindre tous les appareils
const result = await jarvis.voice.processCommand('éteins tout');
console.log(result.text);
```

### Scénario : Réveil du PC

```typescript
// Réveiller le PC (si Wake-on-LAN disponible)
const result = await jarvis.voice.processCommand('allume mon PC');

if (result.success) {
  console.log('PC réveillé avec succès');
} else {
  console.log('Erreur:', result.error);
}
```

## Intégration avec l'application Desktop

```typescript
// Dans votre application Tauri
import { createJarvis } from '../jarvis/core';

const jarvis = createJarvis();

// Charger les appareils sauvegardés
const savedData = await loadFromStorage();
if (savedData) {
  jarvis.catalog.import(savedData);
}

// Gérer les commandes de l'utilisateur
async function handleCommand(command: string) {
  const response = await jarvis.voice.processCommand(command);
  
  // Mettre à jour l'interface
  updateUI(response);
  
  // Sauvegarder l'état
  await saveToStorage(jarvis.catalog.export());
  
  return response;
}
```

## Sécurité

```typescript
// Vérifier les autorisations avant chaque action
const device = jarvis.catalog.getDevice('pc-001');

if (!device?.authorized) {
  console.error('Appareil non autorisé');
  return;
}

// Les actions sensibles nécessitent une confirmation
if (action.type === 'power' && action.name === 'shutdown') {
  const confirmed = await askUserConfirmation();
  if (!confirmed) {
    return;
  }
}
```

## Dépannage

### L'appareil ne répond pas

```typescript
const device = jarvis.catalog.getDevice('pc-001');

if (device?.status === 'unreachable') {
  console.log('Appareil inaccessible');
  // Vérifier la connexion réseau
  // Vérifier que l'appareil est sous tension
}
```

### Commande non reconnue

```typescript
const result = await jarvis.voice.processCommand('commande inconnue');

if (!result.success) {
  console.log('Erreur:', result.error);
  console.log('Utilisez "aide" pour voir les commandes disponibles');
}
```

### Capacité non supportée

```typescript
const device = jarvis.catalog.getDevice('light-001');

if (!device?.capabilities.brightness) {
  console.log('Cette lampe ne supporte pas le contrôle de luminosité');
}
```

## Documentation supplémentaire

- [Architecture complète](docs/JARVIS_ARCHITECTURE.md)
- [Rapport Phase 1](docs/PHASE1_REPORT.md)
- [Tests unitaires](jarvis/core/tests/jarvis.test.ts)
