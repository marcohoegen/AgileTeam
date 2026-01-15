// Express API Routes
import { Router, Request, Response } from 'express';
import * as repo from '../db/repository';
import { agentOrchestrator } from '../agents/orchestrator';
import type { CreateProjectRequest, SubmitFeedbackRequest } from '../types';

export const router = Router();

// ============================================================================
// Projects
// ============================================================================

router.get('/projects', (_req: Request, res: Response) => {
  const projects = repo.getAllProjects();
  res.json({ success: true, data: projects });
});

router.get('/projects/active', (_req: Request, res: Response) => {
  const projects = repo.getActiveProjects();
  res.json({ success: true, data: projects });
});

router.get('/projects/:id', (req: Request, res: Response) => {
  const project = repo.getProject(req.params.id);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }
  res.json({ success: true, data: project });
});

router.post('/projects', async (req: Request, res: Response) => {
  try {
    const request = req.body as CreateProjectRequest;
    const project = await agentOrchestrator.createNewProject(request);
    res.status(201).json({ success: true, data: project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/projects/:id/start', async (req: Request, res: Response) => {
  try {
    const project = repo.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    await agentOrchestrator.startProject(project.id);
    const updatedProject = repo.getProject(project.id);
    res.json({ success: true, data: updatedProject });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/projects/:id/stop', (req: Request, res: Response) => {
  try {
    const project = repo.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    agentOrchestrator.stopProject(project.id);
    const updatedProject = repo.updateProject(project.id, { isRunning: false, status: 'paused' });
    res.json({ success: true, data: updatedProject });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/projects/:id', (req: Request, res: Response) => {
  const deleted = repo.deleteProject(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }
  res.json({ success: true });
});

// ============================================================================
// Sprints
// ============================================================================

router.get('/projects/:projectId/sprints', (req: Request, res: Response) => {
  const sprints = repo.getSprintsByProject(req.params.projectId);
  res.json({ success: true, data: sprints });
});

router.get('/sprints/:id', (req: Request, res: Response) => {
  const sprint = repo.getSprint(req.params.id);
  if (!sprint) {
    return res.status(404).json({ success: false, error: 'Sprint not found' });
  }
  res.json({ success: true, data: sprint });
});

// ============================================================================
// Stories
// ============================================================================

router.get('/sprints/:sprintId/stories', (req: Request, res: Response) => {
  const stories = repo.getStoriesBySprint(req.params.sprintId);
  res.json({ success: true, data: stories });
});

router.get('/projects/:projectId/stories', (req: Request, res: Response) => {
  const stories = repo.getStoriesByProject(req.params.projectId);
  res.json({ success: true, data: stories });
});

router.get('/stories/:id', (req: Request, res: Response) => {
  const story = repo.getStory(req.params.id);
  if (!story) {
    return res.status(404).json({ success: false, error: 'Story not found' });
  }
  res.json({ success: true, data: story });
});

// ============================================================================
// Feedback
// ============================================================================

router.post('/sprints/:sprintId/feedback', async (req: Request, res: Response) => {
  try {
    const sprint = repo.getSprint(req.params.sprintId);
    if (!sprint) {
      return res.status(404).json({ success: false, error: 'Sprint not found' });
    }
    
    const request = req.body as SubmitFeedbackRequest;
    const feedback = repo.createSprintFeedback({
      sprintId: sprint.id,
      projectId: sprint.projectId,
      overallRating: request.overallRating,
      feedback: request.feedback,
      improvementSuggestions: request.improvementSuggestions,
      newFeatureRequests: request.newFeatureRequests,
      bugsFound: request.bugsFound,
    });
    
    // Update sprint with feedback
    repo.updateSprint(sprint.id, {
      feedbackReceived: request.feedback,
      feedbackReceivedAt: new Date().toISOString(),
      status: 'completed',
    });
    
    // Notify orchestrator to start next sprint
    await agentOrchestrator.handleFeedbackReceived(sprint.projectId, feedback);
    
    res.json({ success: true, data: feedback });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/projects/:projectId/feedback', (req: Request, res: Response) => {
  const feedback = repo.getFeedbackByProject(req.params.projectId);
  res.json({ success: true, data: feedback });
});

// ============================================================================
// Agent Logs
// ============================================================================

router.get('/projects/:projectId/logs', (req: Request, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 100;
  const logs = repo.getAgentLogsByProject(req.params.projectId, limit);
  res.json({ success: true, data: logs });
});

// ============================================================================
// Notifications
// ============================================================================

router.get('/notifications', (req: Request, res: Response) => {
  const unreadOnly = req.query.unread === 'true';
  const notifications = unreadOnly 
    ? repo.getUnreadNotifications()
    : repo.getAllNotifications();
  res.json({ success: true, data: notifications });
});

router.post('/notifications/:id/read', (req: Request, res: Response) => {
  const success = repo.markNotificationRead(req.params.id);
  res.json({ success });
});

router.post('/notifications/read-all', (_req: Request, res: Response) => {
  repo.markAllNotificationsRead();
  res.json({ success: true });
});

// ============================================================================
// Dashboard
// ============================================================================

router.get('/dashboard/stats', (_req: Request, res: Response) => {
  const stats = repo.getDashboardStats();
  res.json({ success: true, data: stats });
});

// ============================================================================
// Configuration
// ============================================================================

router.get('/config/:key', (req: Request, res: Response) => {
  const value = repo.getConfig(req.params.key);
  res.json({ success: true, data: value });
});

router.put('/config/:key', (req: Request, res: Response) => {
  const { value } = req.body;
  repo.setConfig(req.params.key, value);
  res.json({ success: true });
});

// ============================================================================
// Health Check
// ============================================================================

router.get('/health', async (_req: Request, res: Response) => {
  // Check Ollama availability
  let ollamaStatus = 'unknown';
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    ollamaStatus = response.ok ? 'connected' : 'error';
  } catch {
    ollamaStatus = 'disconnected';
  }
  
  res.json({
    success: true,
    data: {
      status: 'healthy',
      ollama: ollamaStatus,
      activeProjects: repo.getActiveProjects().length,
      timestamp: new Date().toISOString(),
    },
  });
});
