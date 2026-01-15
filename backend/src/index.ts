// AgileTeam Backend Server
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { router as apiRouter } from './routes/api';
import { initWebSocket } from './websocket';
import { initializeDatabase } from './db/init';

const PORT = process.env.PORT || 3001;

const app = express();

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// API Routes
app.use('/api', apiRouter);

// Health check endpoint at root
app.get('/', (_req, res) => {
  res.json({
    name: 'AgileTeam API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      api: '/api',
      websocket: '/ws',
      health: '/api/health',
    },
  });
});

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// Initialize database and start server
async function start(): Promise<void> {
  console.log('🚀 Starting AgileTeam Backend...');
  
  // Initialize database
  initializeDatabase();
  
  // Create HTTP server
  const server = createServer(app);
  
  // Initialize WebSocket
  initWebSocket(server);
  
  // Start listening
  server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🤖 AgileTeam Backend Server                           ║
║                                                          ║
║   API:       http://localhost:${PORT}/api                  ║
║   WebSocket: ws://localhost:${PORT}/ws                     ║
║   Health:    http://localhost:${PORT}/api/health           ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    `);
  });
}

start().catch(console.error);
