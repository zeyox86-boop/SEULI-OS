# SEULI OS — Objectifs reformulés

> Source : Prompt Maître Officiel V3.0, Parties 1–2, 26–27. Ce document reformule sans ajouter de promesses.

## 1. Identité

- **Nom** : SEULI OS — *Universal Electronic Control Operating System*.
- **Type** : système d'exploitation indépendant, intelligent, graphique, extensible, open source.
- **Devise** : « UN SEUL SYSTÈME. TOUS VOS APPAREILS. »
- **Dépôt** : https://github.com/zeyox86-boop/SEULI-OS

SEULI OS n'est ni une simple application domotique, ni un tableau de bord web, ni un assistant vocal.
C'est un système disposant de ses propres composants système, services, environnement graphique et gestion d'appareils.

## 2. Mission

Réunir dans un environnement unifié :

- Fonctionnement d'un OS moderne ; gestion d'ordinateurs et périphériques.
- Contrôle d'appareils électroniques multi-fabricants ; domotique ; robotique compatible.
- Intelligence artificielle ; contrôle vocal (français en premier) ; visualisation 3D.
- Automatisations ; contrôle à distance ; gestion des utilisateurs ; sécurité et confidentialité.

**Scénario utilisateur cible** : l'utilisateur ouvre SEULI OS, le système découvre les appareils compatibles du réseau local,
les identifie, les classe, affiche leurs capacités réelles et permet de les contrôler depuis une interface centrale —
sans application différente par équipement, sans connaissance des protocoles.

## 3. Principes (non négociables)

1. Fonctionnel réel > maquette. 2. Sécurité dès la conception. 3. Protocoles réels uniquement.
4. Compatibilité vérifiée, jamais affirmée sans preuve. 5. Données personnelles protégées.
6. Simplicité d'interface malgré la complexité technique. 7. Évolutivité. 8. Code documenté.
9. Composants indépendants. 10. Décisions justifiées et tracées (ADR).

## 4. Indépendance et honnêteté

- Distinguer toujours : composants externes / adaptés / développés pour SEULI OS / services fabricants.
- Ne jamais présenter une application au-dessus d'un système existant comme le noyau indépendant de SEULI OS.
- Ne jamais inventer une fonctionnalité, une compatibilité ou un résultat de test.
- Les informations indisponibles restent « inconnues » ; les données de démo sont étiquetées DEMO/SIMULÉ.

## 5. Objectifs par horizon

| Horizon | Objectif mesurable |
|---|---|
| Phase 0 (ce livrable) | Conception complète + prototype du modèle appareils/commandes testé |
| Phase 1 | Design system + tableau de bord + navigation + données de démo étiquetées |
| Phase 2 | Environnement système qui démarre (VM), services fondamentaux |
| Phase 3 | Découverte réseau réelle + identification + association + 1er connecteur |
| Phase 4 | Contrôle réel d'un appareil désigné, résultats vérifiés |
| Phases 5–10 | Extension appareils, IA FR, 3D, Remote, plateformes, stabilisation |

Le succès se mesure aux fonctions réellement disponibles, leur fiabilité, sécurité et qualité — pas à l'apparence seule.

## 6. Hors périmètre explicite

- Contournement de mots de passe, pare-feu, restrictions d'accès ou mécanismes de sécurité.
- Coupure brutale d'alimentation pour simuler un arrêt.
- Commande des fonctions de conduite/braquage/freinage d'un véhicule comme de la domotique.
- IA commandant librement les appareils critiques (serrures, médical, sécurité, électrique).
- Exposition directe des appareils sur Internet.
- Affichage de valeurs fictives comme si elles étaient réelles.
