package com.seuli.os.data

/**
 * Interpréteur de commandes intégré à l'application Android.
 * 
 * IMPORTANT : Ce terminal est un émulateur de commandes spécifique à l'application.
 * Il N'exécute PAS le vrai noyau SEULI OS. Les commandes sont simulées côté Android.
 */
class TerminalEmulator {
    
    private val history = mutableListOf<String>()
    private var currentDir = "/"
    
    /**
     * Exécute une commande et retourne la sortie.
     */
    fun execute(input: String): String {
        history.add(input)
        val parts = input.trim().split(Regex("\\s+"))
        if (parts.isEmpty()) return ""
        
        val cmd = parts[0].lowercase()
        val args = parts.drop(1)
        
        return when (cmd) {
            "help" -> help()
            "version" -> version()
            "info" -> info()
            "clear" -> "__CLEAR__"
            "date" -> date()
            "echo" -> echo(args)
            "ls" -> ls(args)
            "pwd" -> pwd()
            "cd" -> cd(args)
            "cat" -> cat(args)
            "history" -> history()
            "whoami" -> "seuli-user"
            "uname" -> uname(args)
            "uptime" -> "up 0 days, 0:00:00 (simulation Android)"
            "exit" -> "__EXIT__"
            else -> "seuli-sh: commande inconnue: $cmd\nTapez 'help' pour la liste des commandes."
        }
    }
    
    private fun help(): String = buildString {
        appendLine("Commandes disponibles :")
        appendLine("  help       - Affiche cette aide")
        appendLine("  version    - Affiche la version de SEULI OS")
        appendLine("  info       - Informations sur le système")
        appendLine("  clear      - Efface l'écran")
        appendLine("  date       - Affiche la date et l'heure")
        appendLine("  echo [txt] - Affiche du texte")
        appendLine("  ls [dir]   - Liste les fichiers")
        appendLine("  pwd        - Affiche le répertoire courant")
        appendLine("  cd [dir]   - Change de répertoire")
        appendLine("  cat [file] - Affiche le contenu d'un fichier")
        appendLine("  history    - Historique des commandes")
        appendLine("  whoami     - Utilisateur courant")
        appendLine("  uname [-a] - Informations système")
        appendLine("  uptime     - Temps de fonctionnement")
        appendLine("  exit       - Ferme le terminal")
        appendLine()
        appendLine("NOTE : Ce terminal est une simulation Android.")
        appendLine("Il n'exécute pas le vrai noyau SEULI OS.")
    }
    
    private fun version(): String = buildString {
        appendLine("SEULI OS Companion v1.0.0")
        appendLine("Noyau cible : SEULI OS dev-latest")
        appendLine("Architecture : x86-64, Multiboot2")
    }
    
    private fun info(): String = buildString {
        appendLine("=== SEULI OS System Info ===")
        appendLine("Application : SEULI OS Companion v1.0.0")
        appendLine("Plateforme : Android (simulation)")
        appendLine("Noyau cible : SEULI OS x86-64")
        appendLine("Boot : Multiboot2 via GRUB")
        appendLine("Console : framebuffer + UART COM1")
        appendLine("FS : SEULIFS")
        appendLine("Note : Ce terminal simule les commandes.")
        appendLine("Le vrai noyau s'exécute dans QEMU/VirtualBox.")
    }
    
    private fun date(): String {
        val now = java.text.SimpleDateFormat(
            "EEE MMM dd HH:mm:ss z yyyy", 
            java.util.Locale.US
        ).format(java.util.Date())
        return now
    }
    
    private fun echo(args: List<String>): String {
        return args.joinToString(" ")
    }
    
    private fun ls(args: List<String>): String {
        val dir = args.firstOrNull() ?: currentDir
        // Simulated filesystem
        return when (dir) {
            "/" -> "bin/  boot/  dev/  etc/  home/  lib/  proc/  root/  sys/  tmp/  usr/  var/"
            "/boot" -> "grub/  seuli-kernel.elf"
            "/etc" -> "seulios.conf  fstab  passwd"
            "/home" -> "seuli-user/"
            "/home/seuli-user" -> "Documents/  Downloads/  Desktop/"
            else -> "ls: $dir: No such file or directory (simulation)"
        }
    }
    
    private fun pwd(): String = currentDir
    
    private fun cd(args: List<String>): String {
        val target = args.firstOrNull() ?: "/home/seuli-user"
        val validDirs = setOf("/", "/boot", "/etc", "/home", "/home/seuli-user",
            "/home/seuli-user/Documents", "/home/seuli-user/Downloads",
            "/home/seuli-user/Desktop")
        return if (target in validDirs) {
            currentDir = target
            ""
        } else {
            "cd: $target: No such directory (simulation)"
        }
    }
    
    private fun cat(args: List<String>): String {
        if (args.isEmpty()) return "cat: missing file argument"
        val file = args[0]
        return when (file) {
            "/etc/seulios.conf" -> "# SEULI OS Configuration\nVERSION=dev-latest\nARCH=x86_64\nBOOT=multiboot2\n"
            "/etc/fstab" -> "# SEULI OS filesystem table\nSEULIFS / seulifs defaults 0 0\n"
            "/etc/passwd" -> "root:x:0:0:root:/root:/bin/seuli-sh\nseuli-user:x:1000:1000::/home/seuli-user:/bin/seuli-sh\n"
            else -> "cat: $file: No such file (simulation)"
        }
    }
    
    private fun history(): String = buildString {
        history.forEachIndexed { index, cmd ->
            appendLine("${index + 1}  $cmd")
        }
    }
    
    private fun uname(args: List<String>): String {
        return if (args.contains("-a")) {
            "SEULIOS seuli-os 1.0.0 #1 SMP x86_64 GNU/Linux (simulation Android)"
        } else {
            "SEULIOS"
        }
    }
}
