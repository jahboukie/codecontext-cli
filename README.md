# 🧠 CodeContextPro CLI v2.0

> **Local-first persistent memory for AI coding assistants**

**End AI amnesia forever.** CodeContextPro CLI v2.0 gives AI coding assistants the persistent memory they've always needed - completely local, lightning fast, and secure.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://badge.fury.io/js/codecontext-cli.svg)](https://www.npmjs.com/package/codecontext-cli)

## 🎉 **What's New in v2.0**

**Major Architecture Upgrade:**
- ✅ **Simplified Licensing** - Clean $99 one-time perpetual license via Polar.sh
- ✅ **Local-First** - Removed Firebase dependency, 100% local SQLite storage
- ✅ **Better Performance** - Native SQLite + FTS5 search, no cloud overhead
- ✅ **Enhanced Security** - All data stays on your machine, no external services
- ✅ **Cleaner Install** - Reduced from 239KB to 17.4KB package size

## 🎯 **The Problem: AI Amnesia**

Current AI coding assistants suffer from "AI amnesia" - they forget:
- 📋 Project architecture and patterns
- 🔄 Previous conversations and decisions  
- 🏗️ Codebase context and conventions
- ✅ What worked (and what didn't)

Every conversation starts from scratch. Endless re-explanation. Wasted time.

## 🚀 **The Solution: Persistent Local Memory**

CodeContextPro CLI provides:

### 🧠 **Infinite Persistent Memory**
- Remember project architecture, patterns, and decisions **forever**
- Context awareness across all AI conversations
- Intelligent search and retrieval with SQLite + FTS5
- **100% local-first** - your data never leaves your machine

### ⚡ **Lightning Fast Search**
- Full-text search powered by SQLite FTS5
- Relevance scoring and ranking
- Sub-millisecond query performance
- Smart content deduplication

### 🔒 **Security First**
- All data stored locally in encrypted SQLite database
- Automatic secret detection and prevention
- No cloud dependencies or data transmission
- Your code context stays private

## 📦 **Installation**

```bash
# Install CodeContext CLI
npm install -g codecontext-cli

# Purchase perpetual license ($99 one-time)
ccpro purchase your-email@example.com

# Activate your license
ccpro activate <license-key> your-email@example.com

# Start building context (use either command)
ccpro remember "This project uses React with TypeScript and follows atomic design patterns"
# OR
codecontext remember "This project uses React with TypeScript and follows atomic design patterns"
```

## 💰 **Pricing**

**$99 One-Time Perpetual License**
- ✅ Unlimited memories and searches
- ✅ Full SQLite + FTS5 search capabilities  
- ✅ Local-first architecture
- ✅ Lifetime updates
- ✅ Single machine license
- ✅ No subscription fees ever

Purchase via [Polar.sh](https://polar.sh) - secure, developer-friendly payments.

## 🎮 **Quick Start**

### 1. Store Your First Memory
```bash
ccpro remember "This API uses REST endpoints with JWT authentication"
```

### 2. Search Your Memories
```bash
ccpro recall "authentication"
ccpro recall "API endpoints"
```

### 3. List Recent Memories
```bash
ccpro list --limit 10
```

### 4. Add Context and Types
```bash
ccpro remember "User model has email, name, and preferences fields" \
  --context "database-schema" \
  --type "model"
```

## 📚 **Commands**

### License Management
```bash
ccpro license                           # Check license status
ccpro purchase <email>                  # Purchase $99 perpetual license
ccpro activate <key> <email>            # Activate license key
```

### Memory Operations
```bash
# Use either 'ccpro' or 'codecontext' command:

ccpro remember <content>                # Store a memory
ccpro remember <content> -c <context>   # Store with context
ccpro remember <content> -t <type>      # Store with type

ccpro recall <query>                    # Search memories
ccpro recall <query> -l 20              # Limit results

ccpro list                              # List recent memories
ccpro list -l 50                        # List more memories

ccpro delete <id>                       # Delete memory by ID
ccpro stats                             # Show statistics

# Alternative command name:
codecontext remember <content>          # Same functionality
codecontext recall <query>              # Same functionality
```

## 🔍 **Search Examples**

```bash
# Find API-related memories
ccpro recall "API endpoints authentication"

# Search for database patterns
ccpro recall "database schema migration"

# Find React component patterns
ccpro recall "React hooks useState"

# Search by context
ccpro recall "error handling" --context "frontend"
```

## 🏗️ **Use Cases**

### For AI Coding Assistants
- **Claude/ChatGPT**: "Recall our previous discussion about the authentication flow"
- **GitHub Copilot**: Store and retrieve coding patterns and conventions
- **Cursor**: Maintain context across editing sessions

### For Development Teams
- **Architecture Decisions**: Remember why certain patterns were chosen
- **Code Conventions**: Store and enforce team coding standards
- **Bug Solutions**: Remember how similar issues were resolved
- **API Documentation**: Keep track of endpoint behaviors and quirks

### For Solo Developers
- **Project Context**: Never lose track of your architectural decisions
- **Learning Notes**: Store insights and patterns you discover
- **Code Snippets**: Remember useful code patterns and solutions
- **Debugging**: Track what worked and what didn't

## 🛡️ **Security & Privacy**

- **🔒 Local-Only**: All data stored in local SQLite database
- **🚫 No Cloud**: Zero data transmission to external servers
- **🔐 Encrypted**: Database encryption for sensitive projects
- **🛡️ Secret Detection**: Automatic prevention of credential storage
- **👤 Private**: Your code context stays on your machine

## 🔧 **Technical Details**

- **Database**: SQLite with FTS5 full-text search
- **Performance**: Sub-millisecond search queries
- **Storage**: Efficient content deduplication
- **Platform**: Cross-platform (Windows, macOS, Linux)
- **Node.js**: Requires Node.js 18+

## 📄 **License**

MIT License - see [LICENSE](LICENSE) file for details.

**Note**: While the CLI tool is MIT licensed, usage requires a valid Polar.sh license key ($99 one-time fee).

## 🆘 **Support**

- 📧 Email: support@codecontextpro.com
- 🐛 Issues: [GitHub Issues](https://github.com/jahboukie/codecontextpro-mes/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/jahboukie/codecontextpro-mes/discussions)

## 🚀 **Get Started Today**

```bash
npm install -g codecontext-cli
ccpro purchase your-email@example.com
```

## 🔄 **Upgrading from v1.x**

If you're upgrading from the previous version:

```bash
# Uninstall old version (if you had the original ccpro)
npm uninstall -g ccpro

# Install new CodeContext CLI
npm install -g codecontext-cli

# Your existing memories are preserved in .codecontext/
```

**Transform your AI coding experience with persistent memory. Never explain your codebase again.**
