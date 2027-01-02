package com.seuli.os.model

/**
 * Représente une application disponible dans SEULI OS.
 */
data class SeuliApp(
    val name: String,
    val description: String,
    val version: String,
    val category: AppCategory,
    val icon: String = "default"
)

enum class AppCategory {
    SYSTEM,
    UTILITIES,
    DEVELOPER_TOOLS,
    MULTIMEDIA,
    NETWORK,
    GAMES
}

/**
 * Liste des applications intégrées à SEULI OS.
 */
object SeuliApps {
    val allApps = listOf(
        SeuliApp("Terminal", "Émulateur de terminal", "1.0", AppCategory.SYSTEM),
        SeuliApp("Gestionnaire de fichiers", "Parcourir les fichiers", "1.0", AppCategory.SYSTEM),
        SeuliApp("Paramètres", "Configuration système", "1.0", AppCategory.SYSTEM),
        SeuliApp("Éditeur de texte", "Éditeur de texte simple", "0.1", AppCategory.UTILITIES),
        SeuliApp("Navigateur", "Navigateur web basique", "0.1", AppCategory.NETWORK),
        SeuliApp("Calculatrice", "Calculatrice scientifique", "1.0", AppCategory.UTILITIES),
        SeuliApp("Horloge", "Horloge et calendrier", "1.0", AppCategory.UTILITIES)
    )
}
