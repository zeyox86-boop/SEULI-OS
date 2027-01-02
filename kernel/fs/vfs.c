/* SEULI FILE SYSTEM — VFS : table de descripteurs et dispatch. */
#include "vfs.h"
#include "seulifs.h"
#include "console.h"

static struct vfs_fd fd_table[VFS_MAX_FDS];
static const struct vfs_ops *backends[VFS_MAX_FSTYPE];

/* Backend SEULIFS. */
static int seulifs_open(const char *path, uint32_t flags, uint32_t *inode_out) {
    (void)flags;
    /* Chercher l'inode par nom. */
    char names[64][SEULIFS_MAX_NAME];
    int n = seulifs_list_files(names, 64);
    for (int i = 0; i < n; i++) {
        int eq = 1;
        for (int j = 0; j < SEULIFS_MAX_NAME; j++)
            if (names[i][j] != path[j]) { eq = 0; break; }
        if (eq) { *inode_out = (uint32_t)i; return 0; }
    }
    return -1;
}
static int seulifs_close(uint32_t inode) { (void)inode; return 0; }
static int seulifs_read(uint32_t inode, uint64_t off, void *buf, uint32_t size) {
    (void)inode; (void)off;
    return seulifs_read_file(NULL, buf, size); /* TODO : par inode */
}
static int seulifs_write(uint32_t inode, uint64_t off, const void *buf, uint32_t size) {
    (void)inode; (void)off; (void)buf; (void)size;
    return -1; /* TODO */
}
static int seulifs_stat(uint32_t inode, void *stat_out) {
    (void)inode; (void)stat_out;
    return -1;
}

static const struct vfs_ops seulifs_ops = {
    .open = seulifs_open,
    .close = seulifs_close,
    .read = seulifs_read,
    .write = seulifs_write,
    .stat = seulifs_stat,
};

void vfs_init(void) {
    for (int i = 0; i < VFS_MAX_FDS; i++) fd_table[i].used = 0;
    for (int i = 0; i < VFS_MAX_FSTYPE; i++) backends[i] = NULL;

    /* FD standards : stdin/stdout/stderr pointent vers la console. */
    fd_table[STDIN_FILENO].used = 1;
    fd_table[STDIN_FILENO].fstype = VFS_FS_DEV;
    fd_table[STDOUT_FILENO].used = 1;
    fd_table[STDOUT_FILENO].fstype = VFS_FS_DEV;
    fd_table[STDERR_FILENO].used = 1;
    fd_table[STDERR_FILENO].fstype = VFS_FS_DEV;

    vfs_register(VFS_FS_SEULIFS, &seulifs_ops);
    console_printf("[VFS] table de %d descripteurs, 3 FD standards, backend SEULIFS\n", VFS_MAX_FDS);
}

int vfs_register(enum vfs_fstype type, const struct vfs_ops *ops) {
    if (type >= VFS_MAX_FSTYPE || !ops) return -1;
    backends[type] = ops;
    return 0;
}

int vfs_open(const char *path, uint32_t flags) {
    if (!path) return -1;
    /* Chercher un FD libre. */
    int fd = -1;
    for (int i = 3; i < VFS_MAX_FDS; i++)
        if (!fd_table[i].used) { fd = i; break; }
    if (fd < 0) return -1;

    /* Dispatcher au backend. */
    const struct vfs_ops *ops = backends[VFS_FS_SEULIFS];
    if (!ops) return -1;
    uint32_t inode;
    if (ops->open(path, flags, &inode) != 0) return -1;

    fd_table[fd].used = 1;
    fd_table[fd].fstype = VFS_FS_SEULIFS;
    fd_table[fd].inode_idx = inode;
    fd_table[fd].pos = 0;
    fd_table[fd].flags = flags;
    for (int i = 0; i < VFS_MAX_PATH && path[i]; i++) fd_table[fd].path[i] = path[i];
    fd_table[fd].path[VFS_MAX_PATH - 1] = '\0';

    console_printf("[VFS] open fd=%d path=%s\\n", fd, path);
    return fd;
}

int vfs_close(int fd) {
    if (fd < 0 || fd >= VFS_MAX_FDS || !fd_table[fd].used) return -1;
    fd_table[fd].used = 0;
    return 0;
}

int vfs_read(int fd, void *buf, uint32_t size) {
    if (fd < 0 || fd >= VFS_MAX_FDS || !fd_table[fd].used || !buf) return -1;
    struct vfs_fd *f = &fd_table[fd];
    const struct vfs_ops *ops = backends[f->fstype];
    if (!ops) return -1;
    int r = ops->read(f->inode_idx, f->pos, buf, size);
    if (r > 0) f->pos += (uint64_t)r;
    return r;
}

int vfs_write(int fd, const void *buf, uint32_t size) {
    if (fd < 0 || fd >= VFS_MAX_FDS || !fd_table[fd].used || !buf) return -1;
    struct vfs_fd *f = &fd_table[fd];
    const struct vfs_ops *ops = backends[f->fstype];
    if (!ops) return -1;
    int r = ops->write(f->inode_idx, f->pos, buf, size);
    if (r > 0) f->pos += (uint64_t)r;
    return r;
}

int vfs_seek(int fd, uint64_t off) {
    if (fd < 0 || fd >= VFS_MAX_FDS || !fd_table[fd].used) return -1;
    fd_table[fd].pos = off;
    return 0;
}

struct vfs_fd *vfs_get_fd(int fd) {
    if (fd < 0 || fd >= VFS_MAX_FDS || !fd_table[fd].used) return NULL;
    return &fd_table[fd];
}
