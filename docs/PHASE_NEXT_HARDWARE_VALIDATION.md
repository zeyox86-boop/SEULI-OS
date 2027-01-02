# SEULI OS — Phase Next : Validation Matérielle

**Date** : 2026-12-31  
**Branch** : `arena/de0601fd-seuli-os`  
**Statut** : 🔄 En cours de validation  
**Commit** : À venir

---

## 🎯 Objectif

Passer de l'architecture logicielle à la **validation sur appareils réels**.  
Distinguer clairement ce qui est **réellement testé** de ce qui est **uniquement codé**.

---

## 📊 Audit Complet des Modules

### 1. Backend Tauri (`applications/desktop/src-tauri/src/network.rs`)

| Fonction | Méthode | Réel ? | Testé sur matériel ? |
|----------|---------|--------|---------------------|
| `get_interfaces` | `ipconfig` / `ip addr` | ✅ Oui | ⏳ CI Windows/Linux |
| `ping_host` | `ping -n/-c` système | ✅ Oui | ⏳ CI + utilisateur |
| `get_arp_cache` | `arp -a` / `ip neigh` | ✅ Oui | ⏳ CI + utilisateur |
| `resolve_hostname` | `nslookup` | ✅ Oui | ⏳ À tester |
| `detect_services` | TCP connect sur 17 ports | ✅ Oui | ⏳ À tester |
| `full_network_scan` | Ping 1-254 + ARP + services + DNS | ✅ Oui | ⏳ À tester |
| `send_wol` | UDP broadcast paquet magique | ✅ Oui | ⏳ À tester sur PC réel |

**Nouveautés ce commit** :
- `resolve_hostname` — Résolution DNS inverse via nslookup
- `detect_services` — Détection TCP de 17 services courants (SSH, HTTP, HTTPS, SMB, mDNS, SSDP, Chromecast, Plex, AirPlay, etc.)
- `full_network_scan` — Scan complet en une seule commande Tauri
- `send_wol` — Envoi réel de paquet Wake-on-LAN via UDP broadcast
- Identification fabricant par préfixe MAC (16 fabricants)
- Estimation du type d'appareil par hostname/services/fabricant
- Distinction nouveau/connu dans les résultats

### 2. Frontend Hook (`useTauriNetwork.ts`)

| Fonction | Réel ? | Notes |
|----------|--------|-------|
| `getInterfaces` | ✅ Appelle Tauri | Retourne interfaces avec MAC |
| `pingHost` | ✅ Appelle Tauri | Ping ICMP système |
| `getArpCache` | ✅ Appelle Tauri | Cache ARP du système |
| `resolveHostname` | ✅ NOUVEAU | Résolution DNS inverse |
| `detectServices` | ✅ NOUVEAU | Détection TCP de services |
| `sendWoL` | ✅ NOUVEAU | WoL via backend Tauri |
| `fullScan` | ✅ AMÉLIORÉ | Utilise `full_network_scan` Tauri (scan complet côté backend) |

**Changement majeur** : Le scan complet est maintenant exécuté **côté backend Rust** en une seule commande, au lieu de 254 pings individuels depuis le frontend. C'est **beaucoup plus rapide** et **plus fiable**.

### 3. NetworkScanner UI

| Élément | Avant | Après |
|---------|-------|-------|
| Progression | ❌ Aucune | ✅ Résumé : détectés, nouveaux, connus, injoignables |
| Services | ❌ Non détectés | ✅ 17 services TCP détectés avec icônes |
| Hostname | ❌ Non résolu | ✅ Via nslookup |
| Fabricant | ❌ Inconnu | ✅ Par préfixe MAC (16 fabricants) |
| Nouveau/Connu | ❌ Pas distingué | ✅ Badge "NOUVEAU" + files d'attente de nommage |
| WoL | ❌ Non disponible | ✅ Bouton ⚡ WoL par appareil |
| Confiance | ⚠️ Statique | ✅ Calculée (90% MAC+fab, 80% MAC, 60% services, 50% ping seul) |

### 4. Device Manager (`jarvis/device-manager/`)

| Module | Code fonctionnel ? | Connecté à l'UI ? | Testé ? |
|--------|-------------------|-------------------|---------|
| `types.ts` | ✅ Types corrects | ✅ Utilisé | ✅ TypeScript |
| `adapter-interface.ts` | ✅ Registry | ⚠️ Via useDeviceManager | ✅ Unit tests |
| `device-registry.ts` | ✅ Index MAC/IP/hostname | ⚠️ Via useDeviceManager | ✅ Unit tests |
| `device-control.ts` | ✅ 5 vérifications | ⚠️ Via useDeviceManager | ⚠️ À tester |
| `device-discovery.ts` | ✅ MAC vendor + type | ⚠️ Via useDeviceManager | ✅ Unit tests |
| `device-persistence.ts` | ✅ IndexedDB | ⚠️ Via useDeviceManager | ✅ Unit tests |
| `custom-commands.ts` | ✅ CRUD + scénarios | ❌ Pas d'UI | ⚠️ À tester |

**Statut** : Architecture complète et fonctionnelle. Le hook `useDeviceManager` connecte l'UI au device manager. Les commandes personnalisées n'ont pas encore d'interface graphique.

### 5. Adaptateurs

| Adaptateur | ID | Capacités réelles | Limitations |
|------------|-----|-------------------|-------------|
| **Windows PC** | `windows-pc` | WoL (paquet magique UDP réel), ping HTTP HEAD, info réseau | Shutdown/restart/standby nécessitent l'agent compagnon |
| **Generic Network** | `generic-network` | Ping HTTP HEAD, info réseau, WoL | Catch-all, capacités minimales |
| **Television** | `television` | WoL, standby (via companion), ping | Nécessite HDMI-CEC ou API fabricant pour contrôle complet |
| **PlayStation 4** | `ps4` | Détection MAC/SSDP/mDNS, WoL | Pas de contrôle UI (API Sony privée) |
| **PlayStation 5** | `ps5` | Détection MAC/SSDP/mDNS, WoL | Pas de contrôle UI (API Sony privée) |

### 6. Windows Companion Agent

| Fonction | Code | Réel sur PC ? |
|----------|------|---------------|
| Enregistrement | ✅ Structure | ❌ Serveur HTTP non implémenté |
| Heartbeat | ✅ Structure | ❌ Non testé |
| Wake-on-LAN | ✅ Paquet magique | ⚠️ À tester sur PC réel |
| Shutdown | ⚠️ Log seulement | ❌ Nécessite processus système |
| Restart | ⚠️ Log seulement | ❌ Nécessite processus système |
| Standby | ⚠️ Log seulement | ❌ Nécessite processus système |
| Get status | ✅ Structure | ❌ Métriques non implémentées |

**Statut** : L'agent compagnon Windows est **scaffoldé mais non fonctionnel**. Il nécessite un serveur HTTP local et des appels système réels pour le shutdown/restart/standby.

### 7. PlayStation

| Fonction | Réel ? | Testé ? |
|----------|--------|---------|
| Détection MAC PS4 | ✅ Préfixes vérifiés | ⏳ Sur console réelle |
| Détection MAC PS5 | ✅ Préfixes vérifiés | ⏳ Sur console réelle |
| Détection SSDP | ✅ Parsing headers | ⏳ Sur console réelle |
| Détection mDNS | ✅ Parsing service | ⏳ Sur console réelle |
| Identification type | ✅ MAC/hostname/manufacturer | ✅ Unit tests |
| Wake-on-LAN | ✅ Paquet magique | ⏳ Sur console réelle |
| Appairage | ❌ Simulé | Sony ne fournit pas d'API |
| Contrôle UI | ❌ Impossible | API Sony privée |
| PKG compagnon | ❌ Impossible | Certificat Sony requis |

**Voir** : `applications/playstation-companion/README.md` pour l'étude de faisabilité complète.

---

## 🧪 Plan de Validation Matérielle

### Tests à effectuer sur réseau réel

#### Test 1 : Scan réseau basique
```
1. Lancer SEULI OS JARVIS sur le réseau domestique
2. Cliquer "SCANNER MON RÉSEAU"
3. Vérifier que les appareils physiques apparaissent :
   - PC Windows 11
   - PlayStation 4
   - PlayStation 5
   - Télévision
   - Smartphones
   - Routeur
4. Vérifier les informations :
   - IP correcte
   - MAC correcte (via ARP)
   - Fabricant identifié
   - Type estimé
   - Services détectés
```

#### Test 2 : Nommage et persistance
```
1. Détecter un nouvel appareil
2. Vérifier que le dialogue de nommage s'ouvre
3. Donner un nom personnalisé
4. Choisir une catégorie
5. Confirmer
6. Relancer un scan
7. Vérifier que l'appareil est reconnu comme "connu"
8. Fermer et rouvrir l'application
9. Vérifier que l'appareil est toujours dans la base
```

#### Test 3 : Wake-on-LAN
```
1. Éteindre un PC compatible WoL
2. Dans SEULI OS, cliquer ⚡ WoL sur l'appareil
3. Vérifier que le PC démarre
4. Documenter le résultat
```

#### Test 4 : PlayStation
```
1. Allumer la PS4
2. Scanner le réseau
3. Vérifier la détection (MAC, type, fabricant)
4. Éteindre la PS4 (mode veille)
5. Tenter le WoL
6. Répéter pour la PS5
7. Documenter les résultats
```

#### Test 5 : Services détectés
```
1. Scanner le réseau
2. Pour chaque appareil, vérifier les services :
   - PC Windows : SMB (445), HTTP (80), SSH (22) ?
   - TV : Chromecast (8008), AirPlay (5353) ?
   - PlayStation : services spécifiques ?
   - Routeur : HTTP (80), HTTPS (443) ?
3. Documenter les services réellement détectés
```

---

## 📋 Résultats de Validation

### Appareil : [À remplir après test]

| Champ | Valeur |
|-------|--------|
| Type et modèle | |
| Adresse IP | |
| Adresse MAC | |
| Méthode de détection | |
| Fabricant identifié | |
| Type estimé | |
| Services détectés | |
| Hostname résolu | |
| Niveau de confiance | |

**Commandes testées** :
- [ ] Ping → Résultat :
- [ ] WoL → Résultat :
- [ ] Informations → Résultat :

**Échecs rencontrés** :

**Limitations** :

---

## 🔍 Distinction des Types de Tests

| Type | Description | Exemple |
|------|-------------|---------|
| **Test unitaire** | Code isolé, mocks | `tests/playstation.test.ts` |
| **Test d'intégration** | Modules connectés | Hook useDeviceManager + DeviceRegistry |
| **Test sur réseau réel** | Appareils physiques | Scan du réseau domestique |
| **Test sur appareil physique** | Commande envoyée et confirmée | WoL sur PC réel |
| **Simulation** | Code écrit mais non testé sur matériel | Shutdown PC via companion |

**Règle** : Un test simulé n'est JAMAIS présenté comme une preuve de fonctionnement matériel.

---

## 📁 Fichiers Modifiés

### Backend Tauri
- `applications/desktop/src-tauri/src/network.rs` — 7 commandes Tauri (ajout: resolve_hostname, detect_services, full_network_scan, send_wol)
- `applications/desktop/src-tauri/src/main.rs` — Enregistrement des 7 commandes

### Frontend
- `applications/desktop/src/hooks/useTauriNetwork.ts` — Hook mis à jour avec nouvelles commandes
- `applications/desktop/src/components/NetworkScanner.tsx` — UI rewrite : progression, services, WoL, nommage en file
- `applications/desktop/src/components/NetworkScanner.css` — Styles pour nouveau/connu, services, WoL
- `applications/desktop/src/components/DeviceNamingDialog.tsx` — Ajout queueCount
- `applications/desktop/src/components/DeviceNamingDialog.css` — Style queue-count

---

## ✅ Checklist de Conformité

- [x] Scanner réseau avec progression réelle (détectés, nouveaux, connus, injoignables)
- [x] Distinction claire des méthodes de détection (ping, ARP, services, DNS)
- [x] Aucune tentative de connexion présentée comme détection réussie
- [x] Services réellement détectés via TCP
- [x] Hostname réellement résolu via nslookup
- [x] Wake-on-LAN réel via UDP broadcast
- [x] Identification fabricant par MAC (16 fabricants)
- [x] Estimation type d'appareil (console, TV, PC, etc.)
- [x] Nommage en file d'attente pour plusieurs nouveaux appareils
- [x] Persistance IndexedDB
- [x] Distinction nouveau/connu dans l'UI
- [x] Pas de faux boutons — chaque bouton appelle une vraie fonction
- [x] Limitations documentées honnêtement

---

## 🔮 Prochaines Étapes

### Immédiat (après ce commit)
1. **Test sur réseau réel** — Scanner le réseau domestique
2. **Test WoL** — Sur PC Windows compatible
3. **Test PlayStation** — Détection PS4/PS5 sur réseau

### Court terme
4. **Agent compagnon Windows** — Serveur HTTP + commandes système réelles
5. **UI Commandes Personnalisées** — Page de gestion des commandes
6. **UI Scénarios** — Création visuelle de scénarios

### Moyen terme
7. **Autres adaptateurs** — Android, Smart Home (Hue, Tuya)
8. **HDMI-CEC** — Si adaptateur matériel disponible
9. **mDNS/SSDP côté Rust** — Avec dépendances externes

---

**Dernière mise à jour** : 2026-12-31  
**Branch** : `arena/de0601fd-seuli-os`
