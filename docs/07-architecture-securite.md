# SEULI OS — Architecture de sécurité

## 1. Principes (Partie 13.1)

Moindre privilège · authentification · autorisation · chiffrement · isolation des services ·
gestion sécurisée des secrets · journalisation · mises à jour vérifiées.

## 2. Comptes et permissions (Parties 12, 13.2)

- Rôles : administrateur principal, utilisateurs secondaires, profils personnalisés, invités (lecture seule par défaut).
- Permissions définies par : utilisateur × appareil × catégorie × commande × mode de connexion (`local`/`remote`).
- Administrateur : ajouter/modifier/révoquer des utilisateurs, consulter les historiques, gérer appareils et intégrations, configurer les paramètres globaux.
- Implémentation Phase 0 : `core/src/seulios/permissions.py` (`PermissionChecker`, `User`, `Role`) — modèle RBAC testé.
- Sessions limitées, protection contre les commandes répétées abusives, limitation des tentatives (à implémenter avec le service d'authentification, Phase 2+).

## 3. Chaîne de sécurité IA (Partie 10.4)

```
Demande → Interprétation → Identification appareil → Vérification capacités
→ Vérification permissions → Validation → Exécution (connecteur) → Vérification résultat → Réponse
```

L'IA n'envoie jamais de commande directe non contrôlée. Actions sensibles = confirmation.
Appareils critiques (`is_critical=True` : véhicules, serrures, électrique, médical, sécurité) :
restrictions renforcées, IA restreinte, protections natives du fabricant conservées.

## 4. Contrôle distant (Partie 7)

- Service distant authentifié, passerelle sécurisée, communications chiffrées, autorisations individuelles, sessions limitées, appareils enregistrés, révocation, historique.
- Commandes distantes limitées : allumer / éteindre / veille (si supporté). Avancé = local uniquement.
- Jamais d'exposition directe des appareils sur Internet. Architecture (VPN / relais / passerelle) : ADR-007, Phase 8.
- Hors-ligne : les fonctions locales continuent si le matériel/protocoles le permettent ; les services indisponibles sont affichés.

## 5. Journalisation (Partie 13.3)

Chaque commande importante : date, utilisateur, appareil, action, mode, résultat, erreur éventuelle.
Informations sensibles exclues (mots de passe, tokens, adresses en clair si sensibles).
Implémentation Phase 0 : `core/src/seulios/audit.py` (`AuditLog`) — journal en mémoire, export JSON prévu.

## 6. Protection réseau

Validation des appareils, association sécurisée, protection contre accès non autorisés, gestion des sessions,
protection anti-abus, contrôle des interfaces exposées. Découverte limitée aux réseaux autorisés ;
aucun contournement de mot de passe, pare-feu ou restriction (Partie 4.2).

## 7. État d'avancement honnête

Phase 0 : modèle de permissions + cycle de vie + journalisation implémentés et testés.
Authentification réelle, chiffrement TLS, gestion des secrets, isolation des services : phases ultérieures.
