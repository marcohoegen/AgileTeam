# Development Guide

This guide covers local development setup and best practices for working with AgileTeam.

## Prerequisites

- **Node.js 18+**: Required for backend and frontend
- **npm 9+**: Package manager
- **Ollama**: Local LLM server
- **Git**: Version control

## Initial Setup

### 1. Clone and Install

```bash
cd /home/marco/repos/AgileTeam
npm install
```

This installs dependencies for all workspaces:
- `backend/`
- `dashboard/`
- `shared/`

### 2. Set Up Ollama

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull recommended models
ollama pull codellama:34b        # Best for powerful machines
ollama pull deepseek-coder:6.7b  # Good for less powerful machines

# Start the server (keep running in a terminal)
ollama serve
```

### 3. Initialize Database

```bash
npm run db:init
```

This creates the SQLite database at `backend/data/agile_team.db`.

### 4. Start Development Servers

```bash
npm run dev
```

Or start individually:

```bash
# Terminal 1: Backend
npm run dev:backend

# Terminal 2: Dashboard
npm run dev:dashboard
```

## Development Workflow

### Backend Development

The backend uses:
- **Express.js** for REST API
- **WebSocket (ws)** for real-time updates
- **better-sqlite3** for database
- **TypeScript** for type safety

Key files:
- `src/index.ts` - Server entry
- `src/routes/api.ts` - API routes
- `src/agents/orchestrator.ts` - Main AI workflow
- `src/agents/prompts.ts` - AI system prompts

To modify agent behavior, edit the prompts in `prompts.ts`.

### Dashboard Development

The dashboard uses:
- **React 18** with TypeScript
- **Vite** for fast development
- **TailwindCSS** for styling
- **React Query** for data fetching
- **Zustand** for state management
- **React Router** for navigation

Key files:
- `src/App.tsx` - Main app and routes
- `src/pages/` - Page components
- `src/lib/api.ts` - API client
- `src/lib/store.ts` - Global state

### Shared Types

The `shared/` workspace contains TypeScript types used by both backend and dashboard. Edit `shared/src/index.ts` to add or modify types.

## Code Quality

### TypeScript

Both backend and frontend use strict TypeScript. Fix type errors before committing:

```bash
cd backend && npx tsc --noEmit
cd dashboard && npx tsc --noEmit
```

### Linting

```bash
cd dashboard && npm run lint
```

## Database Management

### Viewing the Database

```bash
# Install sqlite3 CLI if needed
sudo apt install sqlite3

# Open the database
sqlite3 backend/data/agile_team.db

# Example queries
.tables
SELECT * FROM projects;
SELECT * FROM sprints WHERE project_id = 'xxx';
.quit
```

### Resetting the Database

```bash
rm backend/data/agile_team.db
npm run db:init
```

### Database Schema

See `backend/src/db/init.ts` for the full schema.

## Testing

### Manual Testing

1. Start the development servers
2. Create a test project
3. Watch the agent logs for issues
4. Verify generated files in `projects/`

### API Testing with curl

```bash
# Health check
curl http://localhost:3001/api/health

# List projects
curl http://localhost:3001/api/projects

# Create project
curl -X POST http://localhost:3001/api/projects \
  -H "Content-Type: application/json" \
  -d '{}'

# Start project
curl -X POST http://localhost:3001/api/projects/PROJECT_ID/start

# Stop project
curl -X POST http://localhost:3001/api/projects/PROJECT_ID/stop
```

## Debugging

### Backend Debugging

Add console.log statements or use Node.js inspector:

```bash
cd backend
node --inspect -r tsx/register src/index.ts
```

Then open `chrome://inspect` in Chrome.

### Dashboard Debugging

Use React DevTools and the browser console. State is managed by Zustand and can be inspected.

### Ollama Debugging

```bash
# Test Ollama directly
curl http://localhost:11434/api/generate -d '{
  "model": "codellama:7b",
  "prompt": "Write a hello world in Python",
  "stream": false
}'
```

## Adding New Features

### New API Endpoint

1. Add route in `backend/src/routes/api.ts`
2. Add repository function if needed in `backend/src/db/repository.ts`
3. Add types in `shared/src/index.ts`
4. Update API client in `dashboard/src/lib/api.ts`

### New Agent Role

1. Add system prompt in `backend/src/agents/prompts.ts`
2. Update orchestrator in `backend/src/agents/orchestrator.ts`
3. Add agent role type in `shared/src/index.ts`

### New Dashboard Page

1. Create component in `dashboard/src/pages/`
2. Add route in `dashboard/src/App.tsx`
3. Add navigation in `dashboard/src/components/Layout.tsx`

## Performance Considerations

### Ollama Model Selection

Larger models produce better code but are slower:
- **34B models**: Best quality, 30-60s per response
- **13B models**: Good quality, 10-30s per response
- **7B models**: Acceptable quality, 5-15s per response

### Database Optimization

The database uses WAL mode for better concurrent performance. Indexes are created on commonly queried columns.

### WebSocket

WebSocket is used for real-time updates to minimize polling. Events are broadcast to all connected clients.

## Troubleshooting

### "Cannot connect to Ollama"

```bash
# Check if running
pgrep ollama

# Start if not
ollama serve &
```

### "Out of memory"

Use a smaller model or reduce context length in `shared/src/index.ts`.

### "Database locked"

SQLite can have issues with concurrent writes. The WAL mode helps, but if issues persist, restart the backend.

### "TypeScript errors"

Run `npm install` to ensure all types are available:

```bash
npm install
cd shared && npm run build
```
