package com.seuli.os.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.seuli.os.ui.screens.AboutScreen
import com.seuli.os.ui.screens.AppsScreen
import com.seuli.os.ui.screens.DesktopScreen
import com.seuli.os.ui.screens.DownloadsScreen
import com.seuli.os.ui.screens.FilesScreen
import com.seuli.os.ui.screens.HomeScreen
import com.seuli.os.ui.screens.SettingsScreen
import com.seuli.os.ui.screens.TerminalScreen

/**
 * Routes de navigation de l'application.
 */
object Routes {
    const val HOME = "home"
    const val DESKTOP = "desktop"
    const val FILES = "files"
    const val APPS = "apps"
    const val TERMINAL = "terminal"
    const val DOWNLOADS = "downloads"
    const val SETTINGS = "settings"
    const val ABOUT = "about"
}

/**
 * Navigation principale de l'application SEULI OS.
 */
@Composable
fun SeuliNavigation() {
    val navController = rememberNavController()
    
    NavHost(
        navController = navController,
        startDestination = Routes.HOME
    ) {
        composable(Routes.HOME) {
            HomeScreen(navController = navController)
        }
        composable(Routes.DESKTOP) {
            DesktopScreen(navController = navController)
        }
        composable(Routes.FILES) {
            FilesScreen(navController = navController)
        }
        composable(Routes.APPS) {
            AppsScreen(navController = navController)
        }
        composable(Routes.TERMINAL) {
            TerminalScreen(navController = navController)
        }
        composable(Routes.DOWNLOADS) {
            DownloadsScreen(navController = navController)
        }
        composable(Routes.SETTINGS) {
            SettingsScreen(navController = navController)
        }
        composable(Routes.ABOUT) {
            AboutScreen(navController = navController)
        }
    }
}
