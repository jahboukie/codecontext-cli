/**
 * CodeContextPro CLI Memory Engine
 * Local-first persistent memory with SQLite + FTS5 search
 */

import * as fs from 'fs';
import * as path from 'path';
import { MemoryDatabase, DatabaseMemory } from './database/MemoryDatabase';

export interface Memory {
    id: number;
    content: string;
    context: string;
    type: string;
    timestamp: string;
}

export interface SearchResult {
    id: number;
    content: string;
    relevance: number;
    timestamp: string;
}

export class MemoryEngine {
    private projectPath: string;
    private dbPath: string;
    private database: MemoryDatabase;
    private initialized: boolean = false;

    constructor(projectPath: string) {
        this.projectPath = projectPath;
        this.dbPath = path.join(projectPath, '.codecontext', 'memory.db');
        this.database = new MemoryDatabase(this.dbPath);
    }

    async initialize(): Promise<void> {
        if (this.initialized) return;

        // Ensure .codecontext directory exists
        const codecontextDir = path.dirname(this.dbPath);
        if (!fs.existsSync(codecontextDir)) {
            fs.mkdirSync(codecontextDir, { recursive: true });
        }

        // Initialize database
        await this.database.initialize();
        this.initialized = true;
    }

    async storeMemory(content: string, context: string = '', type: string = 'general'): Promise<number> {
        await this.initialize();

        // Input validation
        if (!content || typeof content !== 'string') {
            throw new Error('Invalid content: must be non-empty string');
        }

        if (content.trim().length === 0) {
            throw new Error('Content cannot be empty or whitespace only');
        }

        if (content.length > 10000) {
            throw new Error('Content too large: max 10,000 characters');
        }

        // Security: Check for potential secrets
        this.validateContentSecurity(content);

        const memory: Omit<DatabaseMemory, 'id'> = {
            content: content.trim(),
            context: context.trim(),
            type: type.trim(),
            timestamp: new Date().toISOString()
        };

        return await this.database.insertMemory(memory);
    }

    async searchMemories(query: string, limit: number = 10): Promise<SearchResult[]> {
        await this.initialize();

        // Input validation
        if (!query || typeof query !== 'string') {
            throw new Error('Invalid query: must be non-empty string');
        }

        if (query.trim().length === 0) {
            throw new Error('Query cannot be empty or whitespace only');
        }

        if (limit < 1 || limit > 100) {
            throw new Error('Limit must be between 1 and 100');
        }

        const results = await this.database.searchMemories(query.trim(), limit);
        
        return results.map(result => ({
            id: result.id,
            content: result.content,
            relevance: result.relevance || 0,
            timestamp: result.timestamp
        }));
    }

    async getAllMemories(limit: number = 50): Promise<Memory[]> {
        await this.initialize();

        if (limit < 1 || limit > 1000) {
            throw new Error('Limit must be between 1 and 1000');
        }

        const results = await this.database.getAllMemories(limit);
        
        return results.map(result => ({
            id: result.id,
            content: result.content,
            context: result.context,
            type: result.type,
            timestamp: result.timestamp
        }));
    }

    async getMemoryById(id: number): Promise<Memory | null> {
        await this.initialize();

        if (!Number.isInteger(id) || id < 1) {
            throw new Error('Invalid memory ID: must be positive integer');
        }

        const result = await this.database.getMemoryById(id);
        
        if (!result) return null;

        return {
            id: result.id,
            content: result.content,
            context: result.context,
            type: result.type,
            timestamp: result.timestamp
        };
    }

    async deleteMemory(id: number): Promise<boolean> {
        await this.initialize();

        if (!Number.isInteger(id) || id < 1) {
            throw new Error('Invalid memory ID: must be positive integer');
        }

        return await this.database.deleteMemory(id);
    }

    async getStats(): Promise<{ total: number; totalSize: number; lastUpdated: string | null }> {
        await this.initialize();
        return await this.database.getStats();
    }

    private validateContentSecurity(content: string): void {
        // Security patterns to detect potential secrets
        const secretPatterns = [
            /sk_[a-zA-Z0-9]{24,}/,  // Stripe secret keys
            /pk_live_[a-zA-Z0-9]{24,}/, // Stripe live public keys
            /AIza[0-9A-Za-z\-_]{35}/, // Google API keys
            /ya29\.[0-9A-Za-z\-_]+/, // Google OAuth tokens
            /AKIA[0-9A-Z]{16}/, // AWS access keys
            /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/, // UUIDs that might be secrets
            /ghp_[a-zA-Z0-9]{36}/, // GitHub personal access tokens
            /gho_[a-zA-Z0-9]{36}/, // GitHub OAuth tokens
            /github_pat_[a-zA-Z0-9]{22}_[a-zA-Z0-9]{59}/, // GitHub fine-grained tokens
        ];

        for (const pattern of secretPatterns) {
            if (pattern.test(content)) {
                throw new Error('SECURITY: Potential secret detected in content. Please remove sensitive information before storing.');
            }
        }

        // Additional checks for common secret keywords
        const lowerContent = content.toLowerCase();
        const secretKeywords = ['password', 'secret', 'token', 'key', 'auth'];
        const suspiciousPatterns = [
            /password\s*[:=]\s*[^\s]+/i,
            /secret\s*[:=]\s*[^\s]+/i,
            /token\s*[:=]\s*[^\s]+/i,
            /api[_\s]*key\s*[:=]\s*[^\s]+/i,
        ];

        for (const pattern of suspiciousPatterns) {
            if (pattern.test(content)) {
                console.warn('⚠️  WARNING: Content may contain sensitive information. Please review before storing.');
                break;
            }
        }
    }

    async close(): Promise<void> {
        if (this.database) {
            await this.database.close();
        }
        this.initialized = false;
    }
}
