/* SEULI FILE SYSTEM — Virtual File System (VFS).
 * Abstraction au-dessus des systèmes de fichiers concrets.
 * Gère une table de descripteurs de fichiers ouverts (process-wide).
 */
#ifndef SEULI_VFS_H
#define SEULI_VFS_H

#include "seuli_types.h"

#define VFS_MAX_FDS     256
#define VFS_MAX_PATH    256
#define VFS_MAX_FSTYPE  4

#define VFS_O_READ   0x01
#define VFS_O_WRITE  0x02
#define VFS_O_CREAT  0x04

/* Type de système de fichiers : identifiant pour dispatch. */
enum vfs_fstype { VFS_FS_NONE = 0, VFS_FS_SEULIFS = 1, VFS_FS_DEV = 2 };

/* Descripteur de fichier ouvert. */
struct vfs_fd {
    int          used;
    enum vfs_fstype fstype;
    uint32_t     inode_idx;     /* index dans le FS sous-jacent */
    uint64_t     pos;           /* position courante */
    uint32_t     flags;         /* O_READ | O_WRITE */
    char         path[VFS_MAX_PATH];
};

/* Opérations d'un backend FS (table de pointeurs). */
struct vfs_ops {
    int  (*open)(const char *path, uint32_t flags, uint32_t *inode_out);
    int  (*close)(uint32_t inode);
    int  (*read)(uint32_t inode, uint64_t off, void *buf, uint32_t size);
    int  (*write)(uint32_t inode, uint64_t off, const void *buf, uint32_t size);
    int  (*stat)(uint32_t inode, void *stat_out);
};

void vfs_init(void);
int  vfs_register(enum vfs_fstype type, const struct vfs_ops *ops);
int  vfs_open(const char *path, uint32_t flags);
int  vfs_close(int fd);
int  vfs_read(int fd, void *buf, uint32_t size);
int  vfs_write(int fd, const void *buf, uint32_t size);
int  vfs_seek(int fd, uint64_t off);
struct vfs_fd *vfs_get_fd(int fd);

/* FD standards : 0=stdin, 1=stdout, 2=stderr. */
#define STDIN_FILENO  0
#define STDOUT_FILENO 1
#define STDERR_FILENO 2

#endif
