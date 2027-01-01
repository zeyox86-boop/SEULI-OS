package com.seuli.os

import android.app.Application
import android.util.Log

/**
 * Application SEULI OS - Point d'entrée Android.
 * Initialise les composants globaux de l'application.
 */
class SeuliApplication : Application() {
    
    companion object {
        const val TAG = "SeuliOS"
        const val VERSION = "1.0.0"
        const val BUILD_DATE = "2026-12-31"
    }
    
    override fun onCreate() {
        super.onCreate()
        Log.i(TAG, "SEULI OS Companion App v$VERSION starting...")
        Log.i(TAG, "Build date: $BUILD_DATE")
    }
}
