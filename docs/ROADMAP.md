# Feuille de route SEULI OS

## Phase 1 — Noyau basique ✅

- [x] Boot Multiboot2 (GRUB)
- [x] Transition 32-bit → 64-bit long mode
- [x] Pagination (identité + higher-half)
- [x] Gestionnaire de mémoire physique (PMM)
- [x] Gestionnaire de mémoire virtuelle (VMM)
- [x] Tas noyau (kmalloc/kfree)
- [x] GDT/IDT/PIC/PIT
- [x] Syscalls (int 0x80)
- [x] Ordonnanceur round-robin
- [x] Console framebuffer + série
- [x] Pilotes : ATA, RTC, RTL8139, Serial

## Phase 2 — Système de fichiers ✅

- [x] VFS (Virtual File System)
- [x] SEULIFS (SEULI File System)
- [x] Chargeur ELF64
- [x] Tests unitaires Phase 2

## Phase 3 — Interface graphique (en cours)

- [x] Pilote framebuffer texte
- [ ] Compositeur graphique 2D
- [ ] Gestionnaire de fenêtres
- [ ] Gestion souris/clavier
- [ ] Bureau graphique
- [ ] Applications graphiques

## Phase 4 — Userland

- [ ] Shell interactif
- [ ] Utilitaires système
- [ ] Installation sur disque
- [ ] Boot persistant

## Phase 5 — Écosystème

- [x] Application Android (Companion)
- [x] Application Desktop (Tauri)
- [x] Workflows CI/CD complets
- [ ] Interface graphique native
- [ ] Installation disque
- [ ] Réseau fonctionnel (TCP/IP)

## Livrables

| Livrable | Statut |
|----------|--------|
| Noyau x86-64 | ✅ Fonctionnel |
| ISO bootable | ✅ Générée |
| Tests CI | ✅ Automatisés |
| App Android | ✅ Compilable |
| App Desktop | ✅ Compilable |
| GUI native | 🔄 En développement |
| Shell | ❌ Non implémenté |
| Installation disque | ❌ Non implémenté |
