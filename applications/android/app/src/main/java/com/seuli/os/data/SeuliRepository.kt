package com.seuli.os.data

import com.seuli.os.model.BuildInfo
import com.seuli.os.model.SeuliApp
import com.seuli.os.model.SeuliApps
import com.seuli.os.model.SeuliVersion

/**
 * Repository principal pour les données SEULI OS.
 * Fournit les informations sur le système et les applications.
 */
class SeuliRepository {
    
    /**
     * Retourne les informations de build de l'application.
     */
    fun getBuildInfo(): Map<String, String> {
        return mapOf(
            "Application" to BuildInfo.APP_NAME,
            "Version" to BuildInfo.APP_VERSION,
            "Build" to BuildInfo.BUILD_NUMBER.toString(),
            "Date" to BuildInfo.BUILD_DATE,
            "Android min" to BuildInfo.MIN_ANDROID_VERSION,
            "Android cible" to BuildInfo.TARGET_ANDROID_VERSION
        )
    }
    
    /**
     * Retourne la liste des applications SEULI OS.
     */
    fun getApps(): List<SeuliApp> {
        return SeuliApps.allApps
    }
    
    /**
     * Retourne les applications par catégorie.
     */
    fun getAppsByCategory(): Map<String, List<SeuliApp>> {
        return SeuliApps.allApps.groupBy { it.category.name }
    }
    
    /**
     * Simule une dernière version connue de SEULI OS.
     * En production, cette donnée viendrait de l'API GitHub.
     */
    fun getLatestVersion(): SeuliVersion {
        return SeuliVersion(
            version = "dev-latest",
            buildNumber = 1,
            commitSha = "f773224",
            isoUrl = "https://github.com/zeyox86-boop/SEULI-OS/actions",
            isoSha256 = null,
            qemuTestResult = "SUCCESS",
            generatedAt = "2026-12-31T00:00:00Z",
            githubUrl = "https://github.com/zeyox86-boop/SEULI-OS"
        )
    }
}
