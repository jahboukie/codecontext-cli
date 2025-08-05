/**
 * CodeContextPro CLI Memory Database
 * SQLite-based persistent memory storage with FTS5 full-text search
 */

import Database, { Database as DatabaseType } from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface DatabaseMemory {
    id: number;
    content: string;
    context: string;
    type: string;
    timestamp: string;
}

export interface SearchResult extends DatabaseMemory {
    relevance?: number;
}

export class MemoryDatabase {
    private db: DatabaseType | null = null;
    private dbPath: string;
    private initialized: boolean = false;

    constructor(dbPath: string) {
        this.dbPath = dbPath;
    }

    async initialize(): Promise<void> {
        if (this.initialized) return;

        // Ensure directory exists
        const dir = path.dirname(this.dbPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Open database
        this.db = new Database(this.dbPath);
        
        // Enable WAL mode for better performance
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('synchronous = NORMAL');
        this.db.pragma('cache_size = 1000');
        this.db.pragma('temp_store = memory');

        // Create tables
        this.createTables();
        
        console.log('✅ Connected to SQLite database:', this.dbPath);
        console.log('✅ Database schema created successfully');
        
        this.initialized = true;
    }

    private createTables(): void {
        if (!this.db) throw new Error('Database not initialized');

        // Create main memories table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS memories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content TEXT NOT NULL,
                context TEXT DEFAULT '',
                type TEXT DEFAULT 'general',
                timestamp TEXT NOT NULL,
                content_hash TEXT UNIQUE,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create FTS5 virtual table for full-text search
        this.db.exec(`
            CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
                content,
                context,
                type,
                content_id UNINDEXED
            )
        `);

        // Create indexes for performance
        this.db.exec(`
            CREATE INDEX IF NOT EXISTS idx_memories_timestamp ON memories(timestamp);
            CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
            CREATE INDEX IF NOT EXISTS idx_memories_hash ON memories(content_hash);
        `);

        // Create triggers to keep FTS table in sync
        this.db.exec(`
            CREATE TRIGGER IF NOT EXISTS memories_fts_insert AFTER INSERT ON memories BEGIN
                INSERT INTO memories_fts(content, context, type, content_id) 
                VALUES (NEW.content, NEW.context, NEW.type, NEW.id);
            END;
        `);

        this.db.exec(`
            CREATE TRIGGER IF NOT EXISTS memories_fts_delete AFTER DELETE ON memories BEGIN
                DELETE FROM memories_fts WHERE content_id = OLD.id;
            END;
        `);

        this.db.exec(`
            CREATE TRIGGER IF NOT EXISTS memories_fts_update AFTER UPDATE ON memories BEGIN
                DELETE FROM memories_fts WHERE content_id = OLD.id;
                INSERT INTO memories_fts(content, context, type, content_id) 
                VALUES (NEW.content, NEW.context, NEW.type, NEW.id);
            END;
        `);
    }

    async insertMemory(memory: Omit<DatabaseMemory, 'id'>): Promise<number> {
        if (!this.db) throw new Error('Database not initialized');

        const contentHash = crypto.createHash('sha256').update(memory.content).digest('hex');

        const stmt = this.db.prepare(`
            INSERT INTO memories (content, context, type, timestamp, content_hash)
            VALUES (?, ?, ?, ?, ?)
        `);

        try {
            const result = stmt.run(
                memory.content,
                memory.context,
                memory.type,
                memory.timestamp,
                contentHash
            );
            return result.lastInsertRowid as number;
        } catch (error: any) {
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                throw new Error('Memory with identical content already exists');
            }
            throw error;
        }
    }

    async searchMemories(query: string, limit: number = 10): Promise<SearchResult[]> {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            SELECT m.id, m.content, m.context, m.type, m.timestamp,
                   fts.rank as relevance
            FROM memories_fts fts
            JOIN memories m ON m.id = fts.content_id
            WHERE memories_fts MATCH ?
            ORDER BY fts.rank
            LIMIT ?
        `);

        const results = stmt.all(query, limit) as (DatabaseMemory & { relevance: number })[];
        return results;
    }

    async getAllMemories(limit: number = 50): Promise<DatabaseMemory[]> {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            SELECT id, content, context, type, timestamp
            FROM memories
            ORDER BY timestamp DESC
            LIMIT ?
        `);

        return stmt.all(limit) as DatabaseMemory[];
    }

    async getMemoryById(id: number): Promise<DatabaseMemory | null> {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare(`
            SELECT id, content, context, type, timestamp
            FROM memories
            WHERE id = ?
        `);

        const result = stmt.get(id) as DatabaseMemory | undefined;
        return result || null;
    }

    async deleteMemory(id: number): Promise<boolean> {
        if (!this.db) throw new Error('Database not initialized');

        const stmt = this.db.prepare('DELETE FROM memories WHERE id = ?');
        const result = stmt.run(id);
        return result.changes > 0;
    }

    async getStats(): Promise<{ total: number; totalSize: number; lastUpdated: string | null }> {
        if (!this.db) throw new Error('Database not initialized');

        const countStmt = this.db.prepare('SELECT COUNT(*) as total FROM memories');
        const sizeStmt = this.db.prepare('SELECT SUM(LENGTH(content)) as totalSize FROM memories');
        const lastStmt = this.db.prepare('SELECT MAX(timestamp) as lastUpdated FROM memories');

        const countResult = countStmt.get() as { total: number };
        const sizeResult = sizeStmt.get() as { totalSize: number | null };
        const lastResult = lastStmt.get() as { lastUpdated: string | null };

        return {
            total: countResult.total,
            totalSize: sizeResult.totalSize || 0,
            lastUpdated: lastResult.lastUpdated
        };
    }

    async close(): Promise<void> {
        if (this.db) {
            this.db.close();
            this.db = null;
        }
        this.initialized = false;
    }
}
