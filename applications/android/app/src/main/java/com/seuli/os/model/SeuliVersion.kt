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
    val githubUrl: String,
    val releaseUrl: String? = null,
    val apkSha256: String? = null,
    val isStable: Boolean = false
) {
    val shortSha: String
        get() = commitSha.take(7)
    
    val displayName: String
        get() = "SEULI OS $version (build $buildNumber)"
    
    val releaseTag: String
        get() = "v$version"
    
    val isDevBuild: Boolean
        get() = !isStable
    
    val releaseBadge: String
        get() = if (isStable) "✅ STABLE" else "🔧 DEV"
    
    val downloadInfo: String
        get() = "Version $version • Build $buildNumber • ${releaseBadge}"
}
