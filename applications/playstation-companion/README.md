# PlayStation Companion App — Étude de faisabilité

**Date** : 2026-12-31  
**Statut** : 📋 Étude — Développement non lancé  
**Projet** : `applications/playstation-companion/`

---

## 🎯 Objectif

Créer une application compagnon pour PlayStation 4 et PlayStation 5 qui :
- Identifie la console sur laquelle elle est installée
- Communique avec SEULI OS JARVIS
- Permet l'enregistrement de la console
- Transmet les informations autorisées
- Permet des commandes personnalisées

---

## ⚠️ CONTRAINTES OFFICIELLES SONY

### Développement PlayStation

1. **PS4 (Orbis OS)**
   - SDK officiel : **Orbis SDK** (accès restreint aux éditeurs agréés)
   - Nécessite un contrat de développement Sony Interactive Entertainment
   - Pas disponible pour les développeurs indépendants
   - Les PKG signés exigent un certificat développeur

2. **PS5 (Prospero OS)**
   - SDK officiel : accès encore plus restreint que PS4
   - Même système de contrat développeur
   - Pas de programme développeur indépendant public

3. **PKG sur console commerciale**
   - Les consoles de vente au détail (non-devkit) **ne peuvent pas** installer de PKG non signés
   - Les PKG signés nécessitent un certificat Sony
   - Le "jailbreak" n'est PAS une option supportée

### API publiques Sony

| API | PS4 | PS5 | Accès tiers |
|-----|-----|-----|-------------|
| Remote Play | ✅ | ✅ | ❌ (app officielle uniquement) |
| Second Screen | ✅ | ❌ (déprécié) | ⚠️ Limité |
| Companion App | ✅ | ✅ | ❌ (partenaires Sony) |
| Wake-on-LAN | ✅ | ✅ | ✅ (protocole standard) |
| Network Discovery | ✅ | ✅ | ✅ (SSDP/mDNS) |

---

## 🔍 VOIES POSSIBLES

### Voie 1 : Adaptateur réseau uniquement (RECOMMANDÉE)

**Ce qui est déjà implémenté** :
- Détection via MAC, SSDP, mDNS
- Wake-on-LAN (protocole standard)
- Identification PS4/PS5 par préfixe MAC

**Avantages** :
- Fonctionne sans installation sur la console
- Aucun jailbreak requis
- 100% compatible avec les consoles commerciales
- Pas de contrat développeur nécessaire

**Limitations** :
- Pas de contrôle à distance complet
- Pas d'accès à l'interface utilisateur
- Pas de streaming de jeux

### Voie 2 : Application compagnon via SDK officiel

**Requirements** :
- Contrat de développement Sony Interactive Entertainment
- Accès au SDK Orbis (PS4) ou Prospero (PS5)
- Certificat développeur pour signer les PKG
- Validation par Sony

**Faisabilité** : **TRÈS FAIBLE** pour un projet indépendant

### Voie 3 : Seconde Écran API (PS4 uniquement)

**Description** : Sony a documenté une API Second Screen limitée pour PS4.

**Capacités** :
- Découverte de la console sur le réseau
- Envoi de commandes basiques (navigation média)
- Affichage d'informations secondaires

**Limitations** :
- PS4 uniquement (déprécié sur PS5)
- API très limitée
- Nécessite que l'application officielle Second Screen soit active

**Faisabilité** : **MOYENNE** — nécessite reverse engineering de l'API Second Screen

---

## 📁 STRUCTURE DU PROJET (Scaffolding)

```
applications/playstation-companion/
├── README.md                    ← Ce fichier
├── feasibility-study.md         ← Étude détaillée (ce fichier)
├── package.json                 ← Configuration du projet
├── tsconfig.json
├── src/
│   ├── main.ts                  ← Point d'entrée
│   ├── companion-protocol.ts    ← Protocole de communication
│   ├── seuli-bridge.ts          ← Bridge vers SEULI OS
│   ├── console-info.ts          ← Récupération des infos console
│   └── commands.ts              ← Commandes supportées
├── PS4/
│   ├── README.md
│   └── (scaffolding)
└── PS5/
    ├── README.md
    └── (scaffolding)
```

---

## 🚫 CE QUI N'EST PAS FAISABLE

1. **Installer un PKG sur une PS4/PS5 commerciale** — Impossibilité technique sans certificat Sony
2. **Contourner les protections Sony** — Contraire aux conditions d'utilisation
3. **Accéder à l'API Remote Play** — Réservée à l'application officielle Sony
4. **Streamer des jeux** — Nécessite Remote Play officiel
5. **Contrôler l'interface utilisateur** — Pas d'API publique

---

## ✅ CE QUI EST FAISABLE (ET DÉJÀ IMPLÉMENTÉ)

1. **Détection réseau des consoles** — Via MAC, SSDP, mDNS ✅
2. **Wake-on-LAN** — Protocole standard ✅
3. **Identification PS4 vs PS5** — Par préfixe MAC ✅
4. **Interface de gestion** — Onglet PlayStation dans JARVIS ✅
5. **Documentation des limitations** — Honnête et claire ✅

---

## 📋 DÉCISION

**Le projet PlayStation Companion App reste en phase d'étude.**

La voie recommandée est **Voie 1 (Adaptateur réseau)** qui est déjà implémentée et fonctionnelle.

Si une voie de développement autorisée devient disponible (SDK public Sony, programme développeur indépendant), le projet pourra être lancé.

**En attendant, l'adaptateur réseau PlayStation fournit :**
- ✅ Détection des consoles sur le réseau
- ✅ Identification PS4/PS5
- ✅ Wake-on-LAN
- ✅ Interface de gestion dans JARVIS
- ❌ Pas de contrôle à distance complet (impossible sans SDK Sony)

---

## 🔗 RÉFÉRENCES

- [PlayStation Developer Network](https://www.playstation.com/en-us/develop/)
- [Second Screen API Documentation](https://www.playstation.com/en-us/support/)
- [Wake-on-LAN Specification](https://en.wikipedia.org/wiki/Wake-on-LAN)

---

**Dernière mise à jour** : 2026-12-31
