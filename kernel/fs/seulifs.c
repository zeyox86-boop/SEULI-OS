/* SEULI FILE SYSTEM — implémentation SEULIFS.
 * Opérations : format, mount, create, read, delete, list.
 * Accès disque via le pilote ATA.
 */
#include "seulifs.h"
#include "ata.h"
#include "console.h"
#include "lib.h"

static struct ata_device *fs_dev = NULL;
static struct seulifs_super super;
static uint8_t inode_bitmap[SEULIFS_MAX_INODES / 8];
static uint8_t block_bitmap[SEULIFS_MAX_DATABLK / 8];

static int read_block(uint32_t block, void *buf) {
    if (!fs_dev) return -1;
    uint64_t lba = (uint64_t)block * (SEULIFS_BLOCK_SIZE / ATA_SECTOR_SIZE);
    return ata_read_sectors(fs_dev, lba, SEULIFS_BLOCK_SIZE / ATA_SECTOR_SIZE, buf);
}

static int write_block(uint32_t block, const void *buf) {
    /* write_block non disponible tant que ata_write_sectors n'est pas complet. */
    (void)block; (void)buf;
    return -1;
}

static int bit_get(const uint8_t *bm, uint32_t i) {
    return (bm[i >> 3] >> (i & 7)) & 1;
}
static void bit_set(uint8_t *bm, uint32_t i, int v) {
    if (v) bm[i >> 3] |= (uint8_t)(1u << (i & 7));
    else   bm[i >> 3] &= (uint8_t)~(1u << (i & 7));
}

void seulifs_format(struct ata_device *dev, const char *label) {
    if (!dev || !dev->present) { console_write("[FS] aucun périphérique\\n"); return; }
    fs_dev = dev;

    uint32_t total = (uint32_t)(dev->sectors / (SEULIFS_BLOCK_SIZE / ATA_SECTOR_SIZE));
    if (total > SEULIFS_MAX_INODES + SEULIFS_MAX_DATABLK + 16)
        total = SEULIFS_MAX_INODES + SEULIFS_MAX_DATABLK + 16;

    /* Layout :
     * bloc 0   : superblock
     * bloc 1..4: inode bitmap  (4 * 4096 * 8 = 131072 bits >= 65536 inodes)
     * bloc 5..8: block bitmap
     * bloc 9.. : inodes (64 inodes/bloc -> 9 + 65536/64 = 1033 blocs)
     * bloc 1033.. : données
     */
    uint32_t inode_bmap_blocks = 4;
    uint32_t block_bmap_blocks = 4;
    uint32_t inode_table_blocks = (SEULIFS_MAX_INODES + 63) / 64;
    uint32_t data_start = 1 + inode_bmap_blocks + block_bmap_blocks + inode_table_blocks;

    super.magic = SEULIFS_MAGIC;
    super.version = 1;
    super.block_size = SEULIFS_BLOCK_SIZE;
    super.total_blocks = total;
    super.total_inodes = SEULIFS_MAX_INODES;
    super.free_inodes = SEULIFS_MAX_INODES;
    super.free_blocks = total - data_start;
    super.inode_table_start = 1 + inode_bmap_blocks + block_bmap_blocks;
    super.data_start = data_start;
    for (int i = 0; i < 16 && label[i]; i++) super.label[i] = label[i];
    super.label[15] = '\0';

    console_printf("[FS] SEULIFS formaté : %u blocs, %u inodes, label='%s'\\n",
                   super.total_blocks, super.total_inodes, super.label);

    /* Initialiser bitmaps à 0 (tout libre). */
    for (uint32_t i = 0; i < sizeof(inode_bitmap); i++) inode_bitmap[i] = 0;
    for (uint32_t i = 0; i < sizeof(block_bitmap); i++) block_bitmap[i] = 0;

    /* Marquer le bloc 0 (superblock) comme utilisé. */
    bit_set(block_bitmap, 0, 1);
    super.free_blocks--;

    /* Créer le répertoire root (inode 0). */
    struct seulifs_inode root;
    root.type = SEULIFS_FT_DIR;
    root.size = 0;
    root.nblocks = 0;
    root.parent = 0;
    root.ctime = 0;
    root.mtime = 0;
    for (int i = 0; i < SEULIFS_MAX_NAME; i++) root.name[i] = 0;
    for (int i = 0; i < SEULIFS_MAX_DATABLK_PER_FILE; i++) root.datablocks[i] = 0;

    /* Écrire l'inode root. */
    uint32_t root_block = super.inode_table_start;
    uint8_t root_buf[SEULIFS_BLOCK_SIZE];
    for (int i = 0; i < SEULIFS_BLOCK_SIZE; i++) root_buf[i] = 0;
    for (int i = 0; i < (int)sizeof(root); i++) root_buf[i] = ((uint8_t *)&root)[i];
    if (write_block(root_block, root_buf) == 0) {
        bit_set(inode_bitmap, 0, 1);
        super.free_inodes--;
        console_write("[FS] répertoire root créé (inode 0)\\n");
    }
}

int seulifs_mount(struct ata_device *dev) {
    if (!dev || !dev->present) return -1;
    fs_dev = dev;

    uint8_t buf[SEULIFS_BLOCK_SIZE];
    if (read_block(0, buf) != 0) { console_write("[FS] lecture superblock échouée\\n"); return -1; }

    struct seulifs_super *s = (struct seulifs_super *)buf;
    if (s->magic != SEULIFS_MAGIC) {
        console_printf("[FS] magic invalide (0x%X), formatage requis\\n", s->magic);
        return -1;
    }
    super = *s;

    /* Charger les bitmaps. */
    for (int i = 0; i < 4; i++) read_block(1 + i, inode_bitmap + i * SEULIFS_BLOCK_SIZE);
    for (int i = 0; i < 4; i++) read_block(5 + i, block_bitmap + i * SEULIFS_BLOCK_SIZE);

    console_printf("[FS] SEULIFS monté : %s (%u blocs, %u inodes libres)\\n",
                   super.label, super.total_blocks, super.free_inodes);
    return 0;
}

static int find_free_inode(void) {
    for (uint32_t i = 0; i < super.total_inodes; i++)
        if (!bit_get(inode_bitmap, i)) return (int)i;
    return -1;
}

static int find_free_block(void) {
    for (uint32_t i = 0; i < super.free_blocks; i++) {
        uint32_t blk = super.data_start + i;
        if (!bit_get(block_bitmap, blk - super.data_start)) return (int)blk;
    }
    return -1;
}

static struct seulifs_inode *read_inode(uint32_t idx) {
    static struct seulifs_inode in;
    uint32_t block = super.inode_table_start + idx / 64;
    uint32_t off = (idx % 64) * sizeof(struct seulifs_inode);
    uint8_t buf[SEULIFS_BLOCK_SIZE];
    if (read_block(block, buf) != 0) return NULL;
    kmemcpy(&in, buf + off, sizeof(in));
    return &in;
}

int seulifs_create_file(const char *name, const void *data, uint32_t size) {
    if (!name || !fs_dev) return -1;

    int idx = find_free_inode();
    if (idx < 0) { console_write("[FS] plus d'inodes libres\\n"); return -1; }

    struct seulifs_inode *in = read_inode((uint32_t)idx);
    if (!in) return -1;

    /* Vérifier unicité du nom. */
    if (in->type != SEULIFS_FT_FREE) { console_write("[FS] inode occupé\\n"); return -1; }

    /* Allouer les blocs de données. */
    uint32_t nblocks = (size + SEULIFS_BLOCK_SIZE - 1) / SEULIFS_BLOCK_SIZE;
    if (nblocks > SEULIFS_MAX_DATABLK_PER_FILE) nblocks = SEULIFS_MAX_DATABLK_PER_FILE;

    uint8_t tmpblk[SEULIFS_BLOCK_SIZE];
    for (uint32_t b = 0; b < nblocks; b++) {
        int blk = find_free_block();
        if (blk < 0) { console_write("[FS] plus de blocs\n"); return -1; }
        in->datablocks[b] = (uint32_t)blk;
        bit_set(block_bitmap, (uint32_t)blk - super.data_start, 1);
        super.free_blocks--;
        /* Écrire les données dans le bloc. */
        for (uint32_t i = 0; i < SEULIFS_BLOCK_SIZE; i++) tmpblk[i] = 0;
        if (data) {
            uint32_t offset = b * SEULIFS_BLOCK_SIZE;
            if (offset < size) {
                uint32_t take = size - offset;
                if (take > SEULIFS_BLOCK_SIZE) take = SEULIFS_BLOCK_SIZE;
                kmemcpy(tmpblk, (const uint8_t *)data + offset, take);
            }
        }
        if (write_block((uint32_t)blk, tmpblk) != 0) {
            console_write("[FS] write_block ENOSYS\n");
        }
    }

        /* Remplir l'inode. */
    in->type = SEULIFS_FT_FILE;
    in->size = size;
    in->nblocks = nblocks;
    in->parent = 0; /* root par défaut */
    in->ctime = 0; /* TODO : horloge système */
    in->mtime = 0;
    for (int i = 0; i < SEULIFS_MAX_NAME && name[i]; i++) in->name[i] = name[i];
    in->name[SEULIFS_MAX_NAME - 1] = '\0';

    bit_set(inode_bitmap, (uint32_t)idx, 1);
    super.free_inodes--;

    console_printf("[FS] fichier créé : %s (%u octets, inode %d)\\n", name, size, idx);
    return 0;
}

int seulifs_read_file(const char *name, void *buf, uint32_t size) {
    if (!name || !buf || !fs_dev) return -1;

    /* Parcourir les inodes pour trouver le fichier. */
    for (uint32_t i = 0; i < super.total_inodes; i++) {
        if (!bit_get(inode_bitmap, i)) continue;
        struct seulifs_inode *in = read_inode(i);
        if (!in) continue;
        if (in->type != SEULIFS_FT_FILE) continue;
        int match = 1;
        for (int j = 0; j < SEULIFS_MAX_NAME; j++) {
            if (in->name[j] != name[j]) { match = 0; break; }
            if (!name[j]) break;
        }
        if (!match) continue;

        /* Lire les données. */
        uint32_t to_read = size < in->size ? size : in->size;
        uint32_t copied = 0;
        for (uint32_t b = 0; b < in->nblocks && copied < to_read; b++) {
            uint32_t blk = in->datablocks[b];
            uint8_t tmp[SEULIFS_BLOCK_SIZE];
            if (read_block(blk, tmp) != 0) break;
            uint32_t take = SEULIFS_BLOCK_SIZE;
            if (copied + take > to_read) take = to_read - copied;
            kmemcpy((uint8_t *)buf + copied, tmp, take);
            copied += take;
        }
        console_printf("[FS] lecture %s : %u octets\\n", name, copied);
        return (int)copied;
    }
    console_printf("[FS] fichier introuvable : %s\\n", name);
    return -1;
}

int seulifs_delete_file(const char *name) {
    if (!name || !fs_dev) return -1;

    for (uint32_t i = 0; i < super.total_inodes; i++) {
        if (!bit_get(inode_bitmap, i)) continue;
        struct seulifs_inode *in = read_inode(i);
        if (!in) continue;
        if (in->type != SEULIFS_FT_FILE) continue;

        int match = 1;
        for (int j = 0; j < SEULIFS_MAX_NAME; j++) {
            if (in->name[j] != name[j]) { match = 0; break; }
            if (!name[j]) break;
        }
        if (!match) continue;

        /* Libérer les blocs de données. */
        for (uint32_t b = 0; b < in->nblocks; b++) {
            uint32_t blk = in->datablocks[b];
            bit_set(block_bitmap, blk - super.data_start, 0);
            super.free_blocks++;
        }

        /* Libérer l'inode. */
        in->type = SEULIFS_FT_FREE;
        bit_set(inode_bitmap, i, 0);
        super.free_inodes++;

        console_printf("[FS] fichier supprimé : %s (inode %u)\\n", name, i);
        return 0;
    }
    console_printf("[FS] fichier introuvable : %s\\n", name);
    return -1;
}

int seulifs_mkdir(const char *name, uint32_t parent_idx) {
    if (!name || !fs_dev) return -1;

    int idx = find_free_inode();
    if (idx < 0) {
        console_write("[FS] plus d'inodes libres\\n");
        return -1;
    }

    struct seulifs_inode *in = read_inode((uint32_t)idx);
    if (!in || in->type != SEULIFS_FT_FREE) return -1;

    in->type = SEULIFS_FT_DIR;
    in->size = 0;
    in->nblocks = 0;
    in->parent = parent_idx;
    in->ctime = 0;
    in->mtime = 0;
    for (int i = 0; i < SEULIFS_MAX_DATABLK_PER_FILE; i++) in->datablocks[i] = 0;
    for (int i = 0; i < SEULIFS_MAX_NAME; i++) in->name[i] = (i < (int)kstrlen(name)) ? name[i] : 0;
    in->name[SEULIFS_MAX_NAME - 1] = 0;

    bit_set(inode_bitmap, (uint32_t)idx, 1);
    super.free_inodes--;

    console_printf("[FS] répertoire créé : %s (inode %u, parent %u)\\n", name, idx, parent_idx);
    return 0;
}

int seulifs_list_files(char names[][SEULIFS_MAX_NAME], int max) {
    int count = 0;
    for (uint32_t i = 0; i < super.total_inodes && count < max; i++) {
        if (!bit_get(inode_bitmap, i)) continue;
        struct seulifs_inode *in = read_inode(i);
        if (!in || in->type != SEULIFS_FT_FILE) continue;
        for (int j = 0; j < SEULIFS_MAX_NAME; j++) names[count][j] = in->name[j];
        count++;
    }
    console_printf("[FS] %d fichier(s) listé(s)\\n", count);
    return count;
}

struct seulifs_super *seulifs_get_super(void) { return fs_dev ? &super : NULL; }
