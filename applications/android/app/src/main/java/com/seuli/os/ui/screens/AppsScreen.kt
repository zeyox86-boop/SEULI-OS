package com.seuli.os.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.seuli.os.data.SeuliRepository
import com.seuli.os.model.SeuliApp
import com.seuli.os.ui.components.SeuliTopBar

/**
 * Écran Applications - Liste des applications SEULI OS.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppsScreen(navController: NavController) {
    val repository = remember { SeuliRepository() }
    val apps = remember { repository.getApps() }
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Applications") },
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
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            items(apps) { app ->
                AppListItem(app = app)
            }
        }
    }
}

@Composable
private fun AppListItem(app: SeuliApp) {
    ListItem(
        headlineContent = { Text(app.name) },
        supportingContent = { Text("${app.description} • v${app.version}") },
        leadingContent = {
            Icon(
                Icons.Default.Apps,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary
            )
        },
        trailingContent = {
            Text(
                text = app.category.name.replace("_", " "),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    )
}
