package com.seuli.os.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.seuli.os.ui.components.SeuliTopBar

/**
 * Simulated file data.
 */
data class FileItem(
    val name: String,
    val isDirectory: Boolean,
    val size: String = "",
    val modified: String = ""
)

/**
 * Écran Gestionnaire de fichiers - simulation.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FilesScreen(navController: NavController) {
    var currentPath by remember { mutableStateOf("/") }
    
    val files = remember(currentPath) {
        when (currentPath) {
            "/" -> listOf(
                FileItem("boot", true, "", "2026-12-31"),
                FileItem("etc", true, "", "2026-12-31"),
                FileItem("home", true, "", "2026-12-31"),
                FileItem("usr", true, "", "2026-12-31"),
                FileItem("var", true, "", "2026-12-31"),
                FileItem("tmp", true, "", "2026-12-31"),
                FileItem("seulios.conf", false, "256 B", "2026-12-31")
            )
            "/boot" -> listOf(
                FileItem("..", true, "", ""),
                FileItem("grub", true, "", "2026-12-31"),
                FileItem("seuli-kernel.elf", false, "128 KB", "2026-12-31")
            )
            "/home" -> listOf(
                FileItem("..", true, "", ""),
                FileItem("seuli-user", true, "", "2026-12-31")
            )
            "/home/seuli-user" -> listOf(
                FileItem("..", true, "", ""),
                FileItem("Documents", true, "", "2026-12-31"),
                FileItem("Downloads", true, "", "2026-12-31"),
                FileItem("Desktop", true, "", "2026-12-31"),
                FileItem("welcome.txt", false, "1.2 KB", "2026-12-31")
            )
            else -> listOf(FileItem("..", true, "", ""))
        }
    }
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(currentPath) },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Retour")
                    }
                },
                actions = {
                    IconButton(onClick = {
                        if (currentPath != "/") {
                            currentPath = currentPath.substringBeforeLast("/")
                            if (currentPath.isEmpty()) currentPath = "/"
                        }
                    }) {
                        Icon(Icons.Default.ArrowUpward, contentDescription = "Parent")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary,
                    navigationIconContentColor = MaterialTheme.colorScheme.onPrimary,
                    actionIconContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        }
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            items(files) { file ->
                ListItem(
                    headlineContent = { Text(file.name) },
                    supportingContent = {
                        if (file.size.isNotEmpty()) {
                            Text("${file.size} - ${file.modified}")
                        }
                    },
                    leadingContent = {
                        Icon(
                            if (file.isDirectory) Icons.Default.Folder else Icons.Default.InsertDriveFile,
                            contentDescription = null,
                            tint = if (file.isDirectory) MaterialTheme.colorScheme.primary
                                   else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}
