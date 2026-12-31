# SEULI OS — Audit du dépôt (Phase 0)

> Date : 2026-12-31 · Référentiel : `zeyox86-boop/SEULI-OS` · Commit audité : `12725df` (Initial commit)
> Méthode : inspection directe du checkout local (`git status`, `git log`, `find`, lecture de `README.md`). Aucune hypothèse sur des fichiers non inspectés.

## 1. Contenu constaté

| Élément | État constaté |
|---|---|
| Fichiers suivis | 1 seul : `README.md` |
| Contenu de `README.md` | `# SEULI-OS` (une ligne, sans description) |
| Code source | Aucun (aucun langage, aucun module) |
| Structure de dossiers | Aucune (pas de `core/`, `kernel/`, `docs/`, `tests/`, etc.) |
| Licence | Aucune (`LICENSE` absent) |
| Documentation | Aucune |
| Tests | Aucun |
| CI / scripts | Aucun |
| Historique Git | 1 commit : `12725df Initial commit` (2026-12-31) |
| Branches | `main` + branche de travail `arena/de0601fd-seuli-os` |
| Remote | `https://github.com/zeyox86-boop/SEULI-OS.git` |

Commandes exécutées pour cet audit :

```bash
git status
git log --oneline -10
git branch -a
find . -type f -not -path './.git/*'
cat README.md
```

## 2. Conclusion de l'audit

Le dépôt est **vierge**. Il ne contient ni prototype, ni maquette, ni noyau, ni interface.
Toute affirmation de fonctionnalité existante serait donc fausse. Le projet démarre à la **Phase 0 — Audit et conception**.

Conséquence directe (Partie 25 du prompt maître) : la première mission n'est pas de coder toutes les fonctionnalités,
mais de poser les fondations : objectifs, décisions, architecture, interfaces, modèles de données, sécurité,
prototype, critères de réussite, feuille de route.

## 3. Exigences confirmées vs hypothèses

### 3.1 Exigences confirmées (issues du prompt maître V3.0)

- SEULI OS = système d'exploitation indépendant, intelligent, graphique, extensible, open source.
- Devise : « UN SEUL SYSTÈME. TOUS VOS APPAREILS. »
- Architecture modulaire : CORE, KERNEL, GUI, CONNECT, DEVICE MANAGER, REMOTE, IA, 3D, AUTOMATION, SECURITY, APP CENTER, SETTINGS, UPDATE, FILE SYSTEM, NETWORK, SERVICES.
- Découverte automatique (mDNS/DNS-SD, SSDP/UPnP, Matter, Bluetooth, WoL, HDMI-CEC, API fabricants) limitée aux réseaux autorisés.
- Niveaux de compatibilité 1 à 5 (détecté → contrôlable).
- Modèle de capacités dynamique : les boutons sont construits depuis les capacités réellement annoncées.
- Cycle de vie des commandes : préparée → autorisée → envoyée → reçue → exécutée → vérifiée / inconnue / échec.
- Contrôle distant limité (allumer / éteindre / veille) et sécurisé.
- GUI futuriste (bleu nuit, cyan, verre translucide) avec barre supérieure, barre latérale, tableau de bord, responsive.
- SEULI IA en français, exécution sécurisée en chaîne (interprétation → vérification → exécution → vérification).
- Automatisations / scénarios avec éditeur.
- Comptes et permissions (admin, utilisateurs, par appareil/catégorie/commande/mode).
- Sécurité dès la conception, journalisation, appareils critiques protégés.
- Règles IA strictes : ne jamais inventer fonctionnalité, compatibilité ou résultat de test.

### 3.2 Hypothèses de travail (à valider — voir `docs/02-decisions-techniques.md`)

| # | Hypothèse | Justification courte |
|---|---|---|
| H1 | Prototype Phase 1 = application userspace (Python) tournant sur Linux x86-64, pas un noyau bootable | Un noyau bootable exige une chaîne de compilation, un matériel cible et des pilotes ; ce serait prématuré sans ces entrées |
| H2 | SEULI CORE démarre comme bibliothèque + service applicatif, pas comme noyau | Permet de valider le modèle appareils/commandes avant tout choix noyau |
| H3 | Choix noyau reporté après étude comparative (monolithique / micro-noyau / hybride) | Partie 3.2 du prompt : ne pas choisir par popularité |
| H4 | GUI Phase 1 = prototype web (HTML/CSS/JS) responsive | Le plus rapide pour valider l'UX ; le choix définitif (web vs natif) reste ouvert |
| H5 | Premier appareil réel (Phase 4) = à désigner par le porteur (marque/modèle exact) | Sans modèle exact, aucun connecteur réel ne peut être affirmé |
| H6 | Licence recommandée : Apache-2.0 (à valider) | Voir `docs/02-decisions-techniques.md` § Licence |

## 4. Décisions techniques ouvertes (liste exhaustive)

| ID | Décision | Impact | Statut |
|---|---|---|---|
| D1 | Architecture noyau (mono / micro / hybride) | Tout le système bas niveau | Ouverte — étude en `docs/02-decisions-techniques.md` |
| D2 | Langage(s) du CORE et des services | Performance, maintenabilité, recrutement | Ouverte — prototype Python proposé, à valider |
| D3 | Technologie GUI (web / native / hybride) | UX, portabilité, effort | Ouverte — prototype web proposé |
| D4 | Premier appareil réel de test (Phase 4) | Connecteur, protocole, tests matériels | Ouverte — nécessite marque + modèle + accès |
| D5 | Modèle IA (local / distant / hybride) + fournisseur éventuel | Confidentialité, hors-ligne, coût | Ouverte |
| D6 | Licence principale + politique dépendances | Juridique, redistribution | Ouverte — Apache-2.0 recommandé |
| D7 | Matériel cible Phase 2 (machine virtuelle ? quel hyperviseur ?) | Chaîne de compilation, boot | Ouverte |
| D8 | Protocole de contrôle distant (VPN / relais / passerelle) | Sécurité, exposition réseau | Ouverte |
| D9 | Formats 3D (glTF/GLB) et moteur | Performance, licences modèles | Ouverte |
| D10 | Gestionnaire de paquets / signature (Phase 2+) | Sécurité mises à jour | Ouverte |

Aucune de ces décisions n'est bloquante pour la Phase 0/1 proposée ici, car le prototype est conçu pour être indépendant de D1, D3, D4, D5, D7, D8.

## 5. Ce que ce livrable contient (et ne contient pas)

Contient : documentation de conception complète + prototype userspace testé du modèle appareils/capacités/commandes/permissions/journalisation (`core/`), schémas JSON, tests automatisés.

Ne contient pas (et ne prétend pas contenir) : noyau bootable, pilotes, découverte réseau réelle, connecteur réel, GUI finale, IA, 3D, contrôle distant. Ces éléments relèvent des phases ultérieures et sont décrits dans la feuille de route (`docs/10-feuille-de-route.md`).
