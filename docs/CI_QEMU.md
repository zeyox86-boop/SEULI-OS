# SEULI OS — Intégration Continue QEMU

## 🎉 Statut : BOOT QEMU RÉUSSI !

**Le workflow CI valide maintenant avec succès le démarrage du noyau SEULI OS dans QEMU sur GitHub Actions !**

Dernier run réussi : [Run #53061751849](https://github.com/zeyox86-boop/SEULI-OS/actions/runs/53061751849)

---

Ce document décrit le workflow GitHub Actions qui valide automatiquement le démarrage de SEULI OS dans QEMU.

## Workflow

Fichier : `.github/workflows/qemu-boot.yml`

Déclencheurs :
- Push sur `arena/de0601fd-seuli-os` ou `main`
- Pull requests vers `main`
- Déclenchement manuel (`workflow_dispatch`)

## Étapes du workflow

| # | Étape | Outils | Résultat attendu |
|---|-------|--------|------------------|
| 1 | Checkout | git | Dépôt récupéré |
| 2 | Installation | apt-get | GCC, QEMU, GRUB, xorriso installés |
| 3 | Compilation | make | ELF64 produit, vérifié |
| 4 | Vérifications statiques | check_kernel.py | 17/17 OK |
| 5 | Tests Unicorn | make test | 16/16 OK |
| 6 | Tests unitaires P2 | test_phase2.py | 10/10 OK |
| 7 | Génération ISO | make iso | build/seuli-os.iso |
| 8 | Boot QEMU (ISO) | qemu-system-x86_64 | Logs série capturés |
| 9 | Boot QEMU (direct) | qemu-system-x86_64 -kernel | Logs série capturés |
| 10 | Validation | grep sur logs | ≥7 marqueurs sur 10 |
| 11 | Artefacts | upload-artifact | Logs + ELF + ISO |

## Marqueurs de démarrage

Le workflow recherche ces 10 marqueurs dans les logs série :

1. `SEULI KERNEL` — banner affiché
2. `Multiboot2` — infos MB2 reçues
3. `PMM` — gestionnaire mémoire physique initialisé
4. `VMM` — pagination virtuelle active
5. `HEAP` — tas noyau alloué
6. `IRQ` — GDT/IDT/PIC/PIT configurés
7. `SYSCALL` — MSR syscall programmés
8. `SCHED` — ordonnanceur actif
9. `SEULI KERNEL initialise avec succes` — initialisation terminée
10. (optionnel) `preemption activee` — boucle idle atteinte

Seuil de réussite : **7/10 marqueurs minimum**.

## Artefacts

Les fichiers suivants sont uploadés après chaque exécution (rétention 30 jours) :

- `build/qemu-boot-direct.log` : sortie série (méthode -kernel)
- `build/qemu-boot-iso.log` : sortie série (méthode ISO)
- `build/qemu-errors-*.log` : erreurs QEMU (exceptions, resets)
- `build/seuli-kernel.elf` : noyau ELF64
- `build/seuli-os.iso` : image ISO bootable

## Interprétation des résultats

### SUCCESS
Le noyau a démarré dans QEMU. Au moins 7 marqueurs trouvés. Le boot est validé.

### FAILURE
Moins de 7 marqueurs. Causes possibles :
- Header MB2 invalide → GRUB ne charge pas le noyau
- Exception CPU pendant la transition 32→64
- Page fault après activation du paging
- Problème de pile ou de GDT

Consulter les artefacts `qemu-errors-*.log` pour le diagnostic.

## Exécution locale équivalente

```bash
sudo apt install build-essential gcc make qemu-system-x86 \
    grub-pc-bin grub-common grub2-common xorriso mtools

make clean && make
make test
make iso
make run-iso
```

## Limites

- Le workflow utilise `ubuntu-latest` (actuellement Ubuntu 22.04 ou 24.04)
- QEMU émulé (pas de KVM par défaut dans les runners GitHub)
- Temps d'exécution limité à 10 minutes
- Pas de disque virtuel persistant entre les runs
