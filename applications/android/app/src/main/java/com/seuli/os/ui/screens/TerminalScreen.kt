package com.seuli.os.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import com.seuli.os.data.TerminalEmulator
import com.seuli.os.ui.components.SeuliTopBar

/**
 * Écran Terminal - Émulateur de commandes intégré à l'application Android.
 * NOTE : Ce terminal simule des commandes et n'exécute PAS le vrai noyau SEULI OS.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TerminalScreen(navController: NavController) {
    val terminal = remember { TerminalEmulator() }
    var output by remember { mutableStateOf("SEULI OS Terminal v1.0 (simulation Android)\nTapez 'help' pour la liste des commandes.\n\n") }
    var input by remember { mutableStateOf("") }
    val scrollState = rememberScrollState()
    
    LaunchedEffect(output) {
        scrollState.animateScrollTo(scrollState.maxValue)
    }
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Terminal") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Retour")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color(0xFF1B1B1B),
                    titleContentColor = Color(0xFF4CAF50),
                    navigationIconContentColor = Color.White
                )
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(Color(0xFF1B1B1B))
        ) {
            // Zone de sortie
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(scrollState)
                    .padding(8.dp)
            ) {
                Text(
                    text = output,
                    color = Color(0xFF4CAF50),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 13.sp,
                    style = TextStyle(lineHeight = 18.sp)
                )
            }
            
            // Ligne de commande
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF2B2B2B))
                    .padding(8.dp)
            ) {
                Text(
                    text = "seuli@os:~$ ",
                    color = Color(0xFF64B5F6),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 13.sp,
                    modifier = Modifier.padding(end = 4.dp)
                )
                
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    textStyle = TextStyle(
                        color = Color.White,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp
                    ),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFF4CAF50),
                        unfocusedBorderColor = Color(0xFF555555),
                        cursorColor = Color(0xFF4CAF50)
                    )
                )
                
                Spacer(modifier = Modifier.width(8.dp))
                
                Button(
                    onClick = {
                        if (input.isNotBlank()) {
                            val cmdLine = "seuli@os:~$ $input\n"
                            val result = terminal.execute(input)
                            
                            when (result) {
                                "__CLEAR__" -> {
                                    output = ""
                                    input = ""
                                    return@Button
                                }
                                "__EXIT__" -> {
                                    navController.popBackStack()
                                    return@Button
                                }
                                else -> {
                                    output = output + cmdLine + result + "\n\n"
                                }
                            }
                            input = ""
                        }
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF4CAF50)
                    )
                ) {
                    Text("⏎")
                }
            }
        }
    }
}
