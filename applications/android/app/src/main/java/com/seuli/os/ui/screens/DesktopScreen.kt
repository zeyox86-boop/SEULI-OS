package com.seuli.os.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import com.seuli.os.navigation.Routes
import com.seuli.os.ui.components.SeuliTopBar

/**
 * Écran Bureau - Simule un environnement de bureau graphique.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DesktopScreen(navController: NavController) {
    var showStartMenu by remember { mutableStateOf(false) }
    
    Box(modifier = Modifier.fillMaxSize()) {
        // Fond d'écran (dégradé bleu)
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    androidx.compose.ui.graphics.Brush.verticalGradient(
                        colors = listOf(
                            Color(0xFF1565C0),
                            Color(0xFF0D47A1)
                        )
                    )
                )
        )
        
        // Contenu du bureau (icônes)
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            DesktopIcon(
                icon = Icons.Default.Terminal,
                label = "Terminal",
                onClick = { navController.navigate(Routes.TERMINAL) }
            )
            DesktopIcon(
                icon = Icons.Default.Folder,
                label = "Fichiers",
                onClick = { navController.navigate(Routes.FILES) }
            )
            DesktopIcon(
                icon = Icons.Default.Apps,
                label = "Applications",
                onClick = { navController.navigate(Routes.APPS) }
            )
            DesktopIcon(
                icon = Icons.Default.Settings,
                label = "Paramètres",
                onClick = { navController.navigate(Routes.SETTINGS) }
            )
        }
        
        // Barre des tâches en bas
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .height(48.dp)
                .background(Color.Black.copy(alpha = 0.7f))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                // Bouton Démarrer
                TextButton(onClick = { showStartMenu = true }) {
                    Icon(
                        Icons.Default.Computer,
                        contentDescription = "Démarrer",
                        tint = Color.White
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("SEULI", color = Color.White)
                }
                
                // Heure
                Text(
                    text = java.text.SimpleDateFormat("HH:mm").format(java.util.Date()),
                    color = Color.White
                )
            }
        }
    }
}

@Composable
private fun DesktopIcon(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier.width(80.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        IconButton(onClick = onClick) {
            Icon(
                icon,
                contentDescription = label,
                modifier = Modifier.size(48.dp),
                tint = Color.White
            )
        }
        Text(
            text = label,
            color = Color.White,
            style = MaterialTheme.typography.labelSmall
        )
    }
}
