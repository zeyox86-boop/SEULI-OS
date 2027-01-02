/* SEULI FILE SYSTEM — SEULIFS, système de fichiers natif simple.
 * Disque découpé en blocs de 4 KiB :
 *   bloc 0      : superblock
 *   blocs 1..N  : bitmap d'inodes (1 bit / inode)
 *   blocs N+1..M: bitmap de blocs de données (1 bit / bloc)
 *   blocs M+1.. : inodes (64 inodes / bloc)
 *   blocs suivants : données
 *
 * Limites Phase 2 : 65 536 inodes max, 65 536 blocs de données max,
 * noms de fichiers 32 caractères, pas de répertoires imbriqués (plat).
 */
#ifndef SEULI_SEULIFS_H
#define SEULI_SEULIFS_H

#include "seuli_types.h"
#include "ata.h"

#define SEULIFS_MAGIC       0x5345554CUL  /* "SEUL" */
#define SEULIFS_BLOCK_SIZE  4096
#define SEULIFS_MAX_NAME    32
#define SEULIFS_MAX_INODES  65536
#define SEULIFS_MAX_DATABLK 65536
#define SEULIFS_MAX_DATABLK_PER_FILE 128

#define SEULIFS_FT_FREE   0
#define SEULIFS_FT_FILE   1
#define SEULIFS_FT_DIR    2

struct seulifs_super {
    uint32_t magic;
    uint32_t version;
    uint32_t block_size;
    uint32_t total_blocks;
    uint32_t total_inodes;
    uint32_t free_inodes;
    uint32_t free_blocks;
    uint32_t inode_table_start;   /* bloc de début de la table d'inodes */
    uint32_t data_start;          /* bloc de début des données */
    char     label[16];
} __attribute__((packed));

struct seulifs_inode {
    uint32_t type;                /* FT_FILE, FT_DIR, FT_FREE */
    uint32_t size;                /* taille en octets */
    uint32_t nblocks;             /* nombre de blocs de données alloués */
    uint32_t parent;              /* index du répertoire parent (0 = root) */
    uint32_t datablocks[SEULIFS_MAX_DATABLK_PER_FILE]; /* pointeurs directs */
    char     name[SEULIFS_MAX_NAME];
    uint32_t ctime;               /* timestamp de création (secondes) */
    uint32_t mtime;               /* timestamp de modification */
} __attribute__((packed));

/* In-memory : un inode chargé avec son contenu éventuel. */
struct seulifs_file {
    struct seulifs_inode inode;
    uint32_t index;               /* numéro d'inode */
    int      open;
    uint64_t pos;                 /* position de lecture/écriture */
};

void        seulifs_format(struct ata_device *dev, const char *label);
int         seulifs_mount(struct ata_device *dev);
int         seulifs_create_file(const char *name, const void *data, uint32_t size);
int         seulifs_read_file(const char *name, void *buf, uint32_t size);
int         seulifs_delete_file(const char *name);
int         seulifs_mkdir(const char *name, uint32_t parent_idx);
int         seulifs_list_files(char names[][SEULIFS_MAX_NAME], int max);
struct seulifs_super *seulifs_get_super(void);

#endif
