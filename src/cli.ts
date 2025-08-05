#!/usr/bin/env node

/**
 * CodeContextPro CLI - Local-first persistent memory for AI coding assistants
 * $99 one-time perpetual license via Polar.sh
 */

import { Command } from 'commander';
import { MemoryEngine } from './MemoryEngine';
import { LicenseService } from './LicenseService';
import * as path from 'path';
import * as fs from 'fs';

const program = new Command();
const version = '2.0.0';

// Initialize services
const projectPath = process.cwd();
const memoryEngine = new MemoryEngine(projectPath);
const licenseService = new LicenseService(projectPath);

program
  .name('ccpro')
  .description('CodeContextPro CLI - Persistent memory for AI coding assistants')
  .version(version);

// License management commands
program
  .command('license')
  .description('Manage your CodeContextPro license')
  .action(async () => {
    const status = await licenseService.checkLicenseStatus();
    
    if (status.licensed) {
      console.log('✅ License Status: ACTIVE');
      console.log(`📧 ${status.message}`);
      if (status.license) {
        console.log(`🔑 License Key: ${status.license.key.substring(0, 8)}...`);
        console.log(`💻 Machine ID: ${licenseService.getMachineId()}`);
        console.log(`📅 Activated: ${new Date(status.license.activatedAt).toLocaleDateString()}`);
        console.log(`🎯 Type: Perpetual Pro License`);
      }
    } else {
      console.log('❌ License Status: INACTIVE');
      console.log(`📝 ${status.message}`);
      console.log('\n💰 Purchase a license:');
      console.log('   ccpro purchase <your-email>');
      console.log('\n🔑 Activate existing license:');
      console.log('   ccpro activate <license-key> <your-email>');
    }
  });

program
  .command('purchase <email>')
  .description('Purchase a $99 perpetual license via Polar.sh')
  .action(async (email: string) => {
    console.log('🛒 Creating checkout session...');
    
    const result = await licenseService.purchaseLicense(email);
    
    if (result.success && result.checkoutUrl) {
      console.log('✅ Checkout session created!');
      console.log(`💳 Complete your purchase: ${result.checkoutUrl}`);
      console.log('\n📧 After payment, you will receive your license key via email.');
      console.log('🔑 Use "ccpro activate <license-key> <email>" to activate.');
    } else {
      console.error('❌ Failed to create checkout session:', result.error);
      process.exit(1);
    }
  });

program
  .command('activate <license-key> <email>')
  .description('Activate your license key')
  .action(async (licenseKey: string, email: string) => {
    try {
      console.log('🔄 Activating license...');
      
      const license = await licenseService.activateLicense(licenseKey, email);
      
      console.log('✅ License activated successfully!');
      console.log(`📧 Licensed to: ${license.email}`);
      console.log(`💻 Machine ID: ${license.machineId}`);
      console.log(`🎯 Type: Perpetual Pro License`);
      console.log('\n🚀 You can now use all CodeContextPro CLI features!');
      
    } catch (error) {
      console.error('❌ License activation failed:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

// Memory management commands
program
  .command('remember <content>')
  .description('Store a memory')
  .option('-c, --context <context>', 'Context for the memory', '')
  .option('-t, --type <type>', 'Type of memory', 'general')
  .action(async (content: string, options: { context?: string; type?: string }) => {
    await checkLicense();
    
    try {
      const id = await memoryEngine.storeMemory(
        content,
        options.context || '',
        options.type || 'general'
      );
      
      console.log(`✅ Memory stored with ID: ${id}`);
      console.log(`📝 Content: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`);
      
    } catch (error) {
      console.error('❌ Failed to store memory:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('recall <query>')
  .description('Search memories')
  .option('-l, --limit <limit>', 'Maximum number of results', '10')
  .action(async (query: string, options: { limit?: string }) => {
    await checkLicense();
    
    try {
      const limit = parseInt(options.limit || '10');
      const results = await memoryEngine.searchMemories(query, limit);
      
      if (results.length === 0) {
        console.log('🔍 No memories found matching your query.');
        return;
      }
      
      console.log(`🧠 Found ${results.length} memories:`);
      console.log('');
      
      results.forEach((result, index) => {
        console.log(`${index + 1}. [ID: ${result.id}] ${result.content}`);
        console.log(`   📅 ${new Date(result.timestamp).toLocaleString()}`);
        if (result.relevance) {
          console.log(`   🎯 Relevance: ${result.relevance.toFixed(2)}`);
        }
        console.log('');
      });
      
    } catch (error) {
      console.error('❌ Failed to search memories:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List recent memories')
  .option('-l, --limit <limit>', 'Maximum number of memories', '20')
  .action(async (options: { limit?: string }) => {
    await checkLicense();
    
    try {
      const limit = parseInt(options.limit || '20');
      const memories = await memoryEngine.getAllMemories(limit);
      
      if (memories.length === 0) {
        console.log('📝 No memories stored yet.');
        console.log('💡 Use "ccpro remember <content>" to store your first memory.');
        return;
      }
      
      console.log(`📚 Recent memories (${memories.length}):`);
      console.log('');
      
      memories.forEach((memory, index) => {
        console.log(`${index + 1}. [ID: ${memory.id}] ${memory.content.substring(0, 100)}${memory.content.length > 100 ? '...' : ''}`);
        console.log(`   📅 ${new Date(memory.timestamp).toLocaleString()}`);
        console.log(`   🏷️  Type: ${memory.type}`);
        if (memory.context) {
          console.log(`   📍 Context: ${memory.context}`);
        }
        console.log('');
      });
      
    } catch (error) {
      console.error('❌ Failed to list memories:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('delete <id>')
  .description('Delete a memory by ID')
  .action(async (id: string) => {
    await checkLicense();
    
    try {
      const memoryId = parseInt(id);
      if (isNaN(memoryId)) {
        console.error('❌ Invalid memory ID. Must be a number.');
        process.exit(1);
      }
      
      const deleted = await memoryEngine.deleteMemory(memoryId);
      
      if (deleted) {
        console.log(`✅ Memory ${memoryId} deleted successfully.`);
      } else {
        console.log(`❌ Memory ${memoryId} not found.`);
      }
      
    } catch (error) {
      console.error('❌ Failed to delete memory:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('stats')
  .description('Show memory statistics')
  .action(async () => {
    await checkLicense();
    
    try {
      const stats = await memoryEngine.getStats();
      
      console.log('📊 Memory Statistics:');
      console.log(`📝 Total memories: ${stats.total}`);
      console.log(`💾 Total size: ${(stats.totalSize / 1024).toFixed(2)} KB`);
      console.log(`📅 Last updated: ${stats.lastUpdated ? new Date(stats.lastUpdated).toLocaleString() : 'Never'}`);
      console.log(`💻 Database: ${path.join(projectPath, '.codecontext', 'memory.db')}`);
      
    } catch (error) {
      console.error('❌ Failed to get statistics:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

async function checkLicense(): Promise<void> {
  const status = await licenseService.checkLicenseStatus();
  
  if (!status.licensed) {
    console.error('❌ License required to use CodeContextPro CLI');
    console.error(`📝 ${status.message}`);
    console.error('\n💰 Purchase a license: ccpro purchase <your-email>');
    console.error('🔑 Activate license: ccpro activate <license-key> <your-email>');
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Goodbye!');
  await memoryEngine.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await memoryEngine.close();
  process.exit(0);
});

// Parse command line arguments
program.parse();
