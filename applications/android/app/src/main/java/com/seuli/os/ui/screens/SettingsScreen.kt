package com.seuli.os.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.seuli.os.model.BuildInfo
import com.seuli.os.ui.components.SeuliTopBar

/**
 * Écran Paramètres - Configuration de l'application.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(navController: NavController) {
    var darkMode by remember { mutableStateOf(false) }
    var notifications by remember { mutableStateOf(true) }
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Paramètres") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Retour")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary,
                    navigationIconContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .verticalScroll(rememberScrollState())
        ) {
            // Apparence
            ListItem(
                headlineContent = { Text("Mode sombre") },
                supportingContent = { Text("Utiliser le thème sombre") },
                leadingContent = {
                    Icon(Icons.Default.DarkMode, contentDescription = null)
                },
                trailingContent = {
                    Switch(
                        checked = darkMode,
                        onCheckedChange = { darkMode = it }
                    )
                }
            )
            
            HorizontalDivider()
            
            // Notifications
            ListItem(
                headlineContent = { Text("Notifications") },
                supportingContent = { Text("Recevoir les notifications de mises à jour") },
                leadingContent = {
                    Icon(Icons.Default.Notifications, contentDescription = null)
                },
                trailingContent = {
                    Switch(
                        checked = notifications,
                        onCheckedChange = { notifications = it }
                    )
                }
            )
            
            HorizontalDivider()
            
            // Informations
            ListItem(
                headlineContent = { Text("Version de l'application") },
                supportingContent = { Text(BuildInfo.APP_VERSION) },
                leadingContent = {
                    Icon(Icons.Default.Info, contentDescription = null)
                }
            )
            
            HorizontalDivider()
            
            ListItem(
                headlineContent = { Text("Date de build") },
                supportingContent = { Text(BuildInfo.BUILD_DATE) },
                leadingContent = {
                    Icon(Icons.Default.CalendarToday, contentDescription = null)
                }
            )
            
            HorizontalDivider()
            
            // À propos
            ListItem(
                headlineContent = { Text("À propos de SEULI OS") },
                leadingContent = {
                    Icon(Icons.Default.Computer, contentDescription = null)
                },
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
