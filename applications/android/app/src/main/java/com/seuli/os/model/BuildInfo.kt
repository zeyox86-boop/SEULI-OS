package com.seuli.os.model

/**
 * Informations de build de l'application Android.
 */
object BuildInfo {
    const val APP_NAME = "SEULI OS Companion"
    const val APP_VERSION = "1.0.0"
    const val BUILD_NUMBER = 1
    const val BUILD_DATE = "2026-12-31"
    const val MIN_ANDROID_VERSION = "Android 8.0 (API 26)"
    const val TARGET_ANDROID_VERSION = "Android 14 (API 34)"
    
    val fullVersion: String
        get() = "$APP_NAME v$APP_VERSION (build $BUILD_NUMBER)"
}
