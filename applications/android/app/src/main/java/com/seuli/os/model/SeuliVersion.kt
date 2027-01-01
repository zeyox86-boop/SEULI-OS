package com.seuli.os.model

/**
 * Représente une version de SEULI OS disponible au téléchargement.
 */
data class SeuliVersion(
    val version: String,
    val buildNumber: Int,
    val commitSha: String,
    val isoUrl: String?,
    val isoSha256: String?,
    val qemuTestResult: String,
    val generatedAt: String,
    val githubUrl: String
) {
    val shortSha: String
        get() = commitSha.take(7)
    
    val displayName: String
        get() = "SEULI OS $version (build $buildNumber)"
}
