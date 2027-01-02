package com.seuli.os

import com.seuli.os.data.TerminalEmulator
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test

/**
 * Tests unitaires pour l'émulateur de terminal.
 */
class TerminalTest {
    
    private lateinit var terminal: TerminalEmulator
    
    @Before
    fun setup() {
        terminal = TerminalEmulator()
    }
    
    @Test
    fun `help command returns help text`() {
        val result = terminal.execute("help")
        assertTrue(result.contains("Commandes disponibles"))
        assertTrue(result.contains("help"))
        assertTrue(result.contains("version"))
    }
    
    @Test
    fun `version command returns version info`() {
        val result = terminal.execute("version")
        assertTrue(result.contains("SEULI OS"))
        assertTrue(result.contains("1.0.0"))
    }
    
    @Test
    fun `echo command returns input text`() {
        val result = terminal.execute("echo hello world")
        assertEquals("hello world", result)
    }
    
    @Test
    fun `pwd returns current directory`() {
        val result = terminal.execute("pwd")
        assertEquals("/", result)
    }
    
    @Test
    fun `ls root returns directories`() {
        val result = terminal.execute("ls /")
        assertTrue(result.contains("boot"))
        assertTrue(result.contains("etc"))
        assertTrue(result.contains("home"))
    }
    
    @Test
    fun `cd changes directory`() {
        terminal.execute("cd /home/seuli-user")
        val result = terminal.execute("pwd")
        assertEquals("/home/seuli-user", result)
    }
    
    @Test
    fun `cat etc-seulios returns config`() {
        val result = terminal.execute("cat /etc/seulios.conf")
        assertTrue(result.contains("SEULI OS Configuration"))
    }
    
    @Test
    fun `unknown command returns error`() {
        val result = terminal.execute("nonexistent")
        assertTrue(result.contains("commande inconnue"))
    }
    
    @Test
    fun `date command returns date string`() {
        val result = terminal.execute("date")
        // Just verify it doesn't crash and returns something
        assertTrue(result.isNotEmpty())
    }
    
    @Test
    fun `uname returns SEULIOS`() {
        val result = terminal.execute("uname")
        assertEquals("SEULIOS", result)
    }
    
    @Test
    fun `uname -a returns full info`() {
        val result = terminal.execute("uname -a")
        assertTrue(result.contains("SEULIOS"))
        assertTrue(result.contains("x86_64"))
    }
    
    @Test
    fun `clear returns clear signal`() {
        val result = terminal.execute("clear")
        assertEquals("__CLEAR__", result)
    }
    
    @Test
    fun `whoami returns user`() {
        val result = terminal.execute("whoami")
        assertEquals("seuli-user", result)
    }
}
