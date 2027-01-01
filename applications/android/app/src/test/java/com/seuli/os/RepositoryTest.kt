package com.seuli.os

import com.seuli.os.data.SeuliRepository
import com.seuli.os.model.SeuliApps
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test

/**
 * Tests unitaires pour le repository SEULI OS.
 */
class RepositoryTest {
    
    private lateinit var repository: SeuliRepository
    
    @Before
    fun setup() {
        repository = SeuliRepository()
    }
    
    @Test
    fun `getBuildInfo returns all fields`() {
        val info = repository.getBuildInfo()
        assertTrue(info.containsKey("Application"))
        assertTrue(info.containsKey("Version"))
        assertTrue(info.containsKey("Build"))
        assertTrue(info.containsKey("Date"))
    }
    
    @Test
    fun `getApps returns non-empty list`() {
        val apps = repository.getApps()
        assertTrue(apps.isNotEmpty())
    }
    
    @Test
    fun `getApps contains Terminal`() {
        val apps = repository.getApps()
        assertTrue(apps.any { it.name == "Terminal" })
    }
    
    @Test
    fun `getAppsByCategory groups correctly`() {
        val grouped = repository.getAppsByCategory()
        assertTrue(grouped.containsKey("SYSTEM"))
    }
    
    @Test
    fun `getLatestVersion returns valid version`() {
        val version = repository.getLatestVersion()
        assertTrue(version.version.isNotEmpty())
        assertTrue(version.qemuTestResult == "SUCCESS")
        assertTrue(version.commitSha.isNotEmpty())
    }
    
    @Test
    fun `SeuliApps allApps has expected count`() {
        assertTrue(SeuliApps.allApps.size >= 5)
    }
}
