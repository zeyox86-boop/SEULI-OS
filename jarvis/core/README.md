# SEULI OS JARVIS — Core Engine

Moteur principal de l'assistant intelligent SEULI OS JARVIS.

## Fonctionnalités

### Device Catalog
- Gestion complète du catalogue d'appareils
- Organisation par pièces
- Recherche par nom, catégorie, statut
- Export/Import du catalogue

### Device Control
- Contrôle des appareils (allumage, extinction, veille)
- Vérification des capacités
- Gestion des autorisations
- Actions groupées (pièce, tous les appareils)

### Voice Engine
- Reconnaissance des commandes en français
- Support de multiples patterns par intention
- Gestion des erreurs et ambiguïtés
- Historique des commandes

## Installation

```bash
npm install
npm run build
```

## Tests

```bash
npm test
npm run test:coverage
```

## Utilisation

```typescript
import { createJarvis } from './src/index';

// Créer une instance JARVIS
const jarvis = createJarvis();

// Ajouter un appareil
jarvis.catalog.addDevice({
  id: 'pc-001',
  name: 'Mon PC',
  manufacturer: 'Microsoft',
  model: 'Windows 11 PC',
  category: 'computer',
  status: 'off',
  connection: 'local_network',
  capabilities: {
    status: true,
    wake: true,
    shutdown: true,
    restart: true,
  },
  authorized: true,
  lastSeen: new Date().toISOString(),
});

// Commande vocale/textuelle
const response = await jarvis.voice.processCommand('allume mon PC');
console.log(response.text); // "Mon PC allumé"

// Contrôle direct
await jarvis.control.turnOn('pc-001');
await jarvis.control.turnOff('pc-001');
await jarvis.control.standby('pc-001');

// Liste des appareils
const devices = jarvis.catalog.getAllDevices();
const online = jarvis.catalog.getOnlineDevices();
const computers = jarvis.catalog.getDevicesByCategory('computer');
```

## Commandes vocales supportées

- `allume [appareil]` - Allumer un appareil
- `éteins [appareil]` - Éteindre un appareil
- `mets [appareil] en veille` - Mettre en veille
- `redémarre [appareil]` - Redémarrer
- `état de [appareil]` - Vérifier le statut
- `mes appareils` - Liste des appareils
- `éteins tout` - Éteindre tous les appareils
- `aide` - Afficher l'aide

## Architecture

```
src/
├── types.ts              # Types TypeScript
├── device-catalog.ts     # Gestion du catalogue
├── device-control.ts     # Contrôle des appareils
├── voice-engine.ts       # Moteur vocal
└── index.ts             # Export principal

tests/
└── jarvis.test.ts       # Tests unitaires et intégration
```

## Sécurité

- Vérification des autorisations avant chaque action
- Validation des capacités de l'appareil
- Gestion des erreurs détaillée
- Pas d'exécution de commandes arbitraires

## Roadmap

- [ ] Intégration reconnaissance vocale réelle
- [ ] Synthèse vocale française
- [ ] Adaptateurs matériels (Windows, PlayStation, Matter)
- [ ] Scénarios d'automatisation
- [ ] Interface 3D de la maison
- [ ] Historique et apprentissage
