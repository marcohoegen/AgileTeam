# AgileTeam - AI-Powered Autonomous Software Development

🤖 **AgileTeam** is an autonomous AI software development system that creates and improves software projects using a local LLM (via Ollama). It simulates a complete agile team with specialized AI agents working together.

## 🌟 Features

- **Autonomous Project Generation**: AI generates innovative project ideas and develops them from scratch
- **Full Agile Workflow**: Idea → Architecture → Sprint Planning → Development → Testing → Review
- **Multiple Concurrent Projects**: Start, stop, and pause projects on demand
- **Web Dashboard**: Beautiful interface to monitor and manage all projects
- **Feedback Loop**: Review completed sprints and guide future development
- **State Persistence**: All progress is saved and survives restarts
- **Production-Ready Output**: Every sprint produces deployable code with docs

## 🏗️ Architecture

```
AgileTeam/
├── backend/          # Express.js API server
│   ├── src/
│   │   ├── agents/   # AI agent orchestration
│   │   ├── db/       # SQLite database
│   │   └── routes/   # API endpoints
│   └── data/         # SQLite database file
├── dashboard/        # React web interface
│   └── src/
│       ├── components/
│       ├── pages/
│       └── lib/      # API client & state
├── shared/           # Shared TypeScript types
└── projects/         # Generated projects go here
```

## 🚀 Quick Start

### Prerequisites

1. **Node.js 18+** - [Install Node.js](https://nodejs.org/)
2. **Ollama** - Local LLM runner

### Install Ollama

```bash
# Linux/WSL
curl -fsSL https://ollama.com/install.sh | sh

# Start Ollama server
ollama serve

# In another terminal, pull a code-focused model
ollama pull codellama:34b
# OR for less powerful hardware:
ollama pull codellama:13b
ollama pull deepseek-coder:6.7b
```

### Install AgileTeam

```bash
# Navigate to the project
cd /home/marco/repos/AgileTeam

# Install dependencies
npm install

# Initialize the database
npm run db:init

# Start the development servers
npm run dev
```

This starts:
- **Backend API**: http://localhost:3001
- **Dashboard**: http://localhost:3000
- **WebSocket**: ws://localhost:3001/ws

## 📖 Usage

### 1. Create a New Project

1. Open the dashboard at http://localhost:3000
2. Click **"New Project"**
3. The AI will:
   - Generate an innovative project idea
   - Design the architecture
   - Create Sprint 1 with stories
   - Start developing!

### 2. Monitor Progress

- Watch real-time updates in the dashboard
- View agent logs to see AI reasoning
- Check story status and files created

### 3. Provide Feedback

When a sprint completes:
1. You'll see a notification in the dashboard
2. Go to the project detail page
3. Test the generated code
4. Submit your feedback with:
   - Overall rating (1-5 stars)
   - General feedback
   - Improvement suggestions
   - New feature requests
   - Bugs found

The AI will incorporate your feedback into the next sprint!

### 4. Manage Projects

- **Start/Stop**: Control which projects are actively being developed
- **Pause**: Stop a project and resume later (state is saved)
- **Multiple Projects**: Run several projects in parallel

## 🧠 AI Agents

AgileTeam uses specialized AI agents:

| Agent | Role |
|-------|------|
| **Idea Generator** | Creates innovative, FAANG-level project ideas |
| **Architect** | Designs scalable, production-ready architectures |
| **Product Owner** | Creates detailed sprint backlogs with user stories |
| **Developer** | Writes clean, tested, production-ready code |
| **QA Engineer** | Tests implementations against acceptance criteria |
| **Tech Lead** | Reviews overall quality and provides guidance |

## ⚙️ Configuration

### Ollama Model Selection

In the dashboard Settings page, you can select which Ollama model to use:

**Recommended models for code generation:**
- `codellama:34b` - Best quality, needs 32GB+ RAM
- `deepseek-coder:33b` - Excellent for code, needs 32GB+ RAM
- `codellama:13b` - Good balance, needs 16GB RAM
- `phind-codellama:34b` - Tuned for coding tasks

### Project Configuration

Edit `shared/src/index.ts` to change defaults:

```typescript
export const DEFAULT_CONFIG: AgileTeamConfig = {
  ollama: {
    baseUrl: 'http://localhost:11434',
    model: 'codellama:34b',
    contextLength: 16384,
    temperature: 0.7
  },
  projectsPath: '/home/marco/repos/AgileTeam/projects',
  maxConcurrentProjects: 5,
  sprintDurationDays: 7,
  storiesPerSprint: 5
};
```

## 🛠️ Development

### Project Structure

```
backend/
├── src/
│   ├── index.ts           # Server entry point
│   ├── routes/api.ts      # REST API routes
│   ├── websocket.ts       # Real-time updates
│   ├── db/
│   │   ├── init.ts        # Database schema
│   │   └── repository.ts  # Data access layer
│   └── agents/
│       ├── orchestrator.ts    # Main workflow controller
│       ├── prompts.ts         # AI system prompts
│       ├── ollama-client.ts   # Ollama API client
│       └── file-operations.ts # File system operations
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/projects` | GET | List all projects |
| `/api/projects` | POST | Create new project |
| `/api/projects/:id/start` | POST | Start a project |
| `/api/projects/:id/stop` | POST | Stop a project |
| `/api/sprints/:id/feedback` | POST | Submit sprint feedback |
| `/api/dashboard/stats` | GET | Get dashboard statistics |
| `/api/health` | GET | Health check |

### WebSocket Events

| Event | Description |
|-------|-------------|
| `project_created` | New project created |
| `project_started` | Project started running |
| `project_stopped` | Project stopped |
| `phase_complete` | Development phase completed |
| `story_started` | Started working on a story |
| `story_complete` | Story implementation done |
| `sprint_complete` | Sprint finished, awaiting feedback |

## 🗄️ Database

SQLite database stored at `backend/data/agile_team.db`

**Tables:**
- `projects` - Project metadata and status
- `sprints` - Sprint information
- `stories` - User stories with acceptance criteria
- `agent_logs` - AI agent activity logs
- `sprint_feedback` - User feedback history
- `notifications` - Dashboard notifications
- `agent_state` - Resume state for persistence
- `config` - System configuration

## 🐛 Troubleshooting

### Ollama Not Connecting

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not, start it
ollama serve
```

### Database Issues

```bash
# Reinitialize the database
npm run db:init --workspace=backend
```

### Model Too Slow

Try a smaller model:
```bash
ollama pull codellama:7b
```
Then update the model in Settings.

## 📝 License

MIT License - Feel free to use and modify!

## 🙏 Acknowledgments

- [Ollama](https://ollama.com/) - Local LLM runner
- [CodeLlama](https://about.fb.com/news/2023/08/code-llama-ai-for-coding/) - Code-focused LLM

---

Built with ❤️ by AI agents
