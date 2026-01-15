// Database repository functions
import { db } from './init';
import { v4 as uuidv4 } from 'uuid';
import type {
  Project,
  Sprint,
  Story,
  AgentLog,
  SprintFeedback,
  Notification,
  ProjectStatus,
  SprintStatus,
  StoryStatus,
  DashboardStats,
  TechStack,
} from '../types';

// ============================================================================
// Projects
// ============================================================================

export function createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT INTO projects (
      id, name, description, type, status, tech_stack, repository_path,
      created_at, updated_at, current_sprint_id, is_running, idea_rationale,
      architecture_overview, complexity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    project.name,
    project.description,
    project.type,
    project.status,
    JSON.stringify(project.techStack),
    project.repositoryPath,
    now,
    now,
    project.currentSprintId,
    project.isRunning ? 1 : 0,
    project.ideaRationale,
    project.architectureOverview,
    project.complexity
  );
  
  return { ...project, id, createdAt: now, updatedAt: now };
}

export function getProject(id: string): Project | null {
  const stmt = db.prepare('SELECT * FROM projects WHERE id = ?');
  const row = stmt.get(id) as any;
  return row ? mapProjectRow(row) : null;
}

export function getAllProjects(): Project[] {
  const stmt = db.prepare('SELECT * FROM projects ORDER BY created_at DESC');
  const rows = stmt.all() as any[];
  return rows.map(mapProjectRow);
}

export function getActiveProjects(): Project[] {
  const stmt = db.prepare('SELECT * FROM projects WHERE is_running = 1 ORDER BY updated_at DESC');
  const rows = stmt.all() as any[];
  return rows.map(mapProjectRow);
}

export function updateProject(id: string, updates: Partial<Project>): Project | null {
  const project = getProject(id);
  if (!project) return null;
  
  const updatedProject = { ...project, ...updates, updatedAt: new Date().toISOString() };
  
  const stmt = db.prepare(`
    UPDATE projects SET
      name = ?, description = ?, type = ?, status = ?, tech_stack = ?,
      repository_path = ?, updated_at = ?, current_sprint_id = ?, is_running = ?,
      idea_rationale = ?, architecture_overview = ?, complexity = ?
    WHERE id = ?
  `);
  
  stmt.run(
    updatedProject.name,
    updatedProject.description,
    updatedProject.type,
    updatedProject.status,
    JSON.stringify(updatedProject.techStack),
    updatedProject.repositoryPath,
    updatedProject.updatedAt,
    updatedProject.currentSprintId,
    updatedProject.isRunning ? 1 : 0,
    updatedProject.ideaRationale,
    updatedProject.architectureOverview,
    updatedProject.complexity,
    id
  );
  
  return updatedProject;
}

export function deleteProject(id: string): boolean {
  const stmt = db.prepare('DELETE FROM projects WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

function mapProjectRow(row: any): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    type: row.type,
    status: row.status as ProjectStatus,
    techStack: JSON.parse(row.tech_stack || '{}') as TechStack,
    repositoryPath: row.repository_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    currentSprintId: row.current_sprint_id,
    isRunning: Boolean(row.is_running),
    ideaRationale: row.idea_rationale,
    architectureOverview: row.architecture_overview,
    complexity: row.complexity,
  };
}

// ============================================================================
// Sprints
// ============================================================================

export function createSprint(sprint: Omit<Sprint, 'id'>): Sprint {
  const id = uuidv4();
  
  const stmt = db.prepare(`
    INSERT INTO sprints (
      id, project_id, sprint_number, name, goal, status, started_at,
      completed_at, feedback_received, feedback_received_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    sprint.projectId,
    sprint.sprintNumber,
    sprint.name,
    sprint.goal,
    sprint.status,
    sprint.startedAt,
    sprint.completedAt,
    sprint.feedbackReceived,
    sprint.feedbackReceivedAt
  );
  
  return { ...sprint, id };
}

export function getSprint(id: string): Sprint | null {
  const stmt = db.prepare('SELECT * FROM sprints WHERE id = ?');
  const row = stmt.get(id) as any;
  return row ? mapSprintRow(row) : null;
}

export function getSprintsByProject(projectId: string): Sprint[] {
  const stmt = db.prepare('SELECT * FROM sprints WHERE project_id = ? ORDER BY sprint_number ASC');
  const rows = stmt.all(projectId) as any[];
  return rows.map(mapSprintRow);
}

export function updateSprint(id: string, updates: Partial<Sprint>): Sprint | null {
  const sprint = getSprint(id);
  if (!sprint) return null;
  
  const updatedSprint = { ...sprint, ...updates };
  
  const stmt = db.prepare(`
    UPDATE sprints SET
      name = ?, goal = ?, status = ?, started_at = ?,
      completed_at = ?, feedback_received = ?, feedback_received_at = ?
    WHERE id = ?
  `);
  
  stmt.run(
    updatedSprint.name,
    updatedSprint.goal,
    updatedSprint.status,
    updatedSprint.startedAt,
    updatedSprint.completedAt,
    updatedSprint.feedbackReceived,
    updatedSprint.feedbackReceivedAt,
    id
  );
  
  return updatedSprint;
}

function mapSprintRow(row: any): Sprint {
  return {
    id: row.id,
    projectId: row.project_id,
    sprintNumber: row.sprint_number,
    name: row.name,
    goal: row.goal,
    status: row.status as SprintStatus,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    feedbackReceived: row.feedback_received,
    feedbackReceivedAt: row.feedback_received_at,
  };
}

// ============================================================================
// Stories
// ============================================================================

export function createStory(story: Omit<Story, 'id' | 'createdAt' | 'updatedAt'>): Story {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT INTO stories (
      id, sprint_id, project_id, title, description, acceptance_criteria,
      priority, status, story_points, implementation_notes, test_results,
      files_created, files_modified, story_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    story.sprintId,
    story.projectId,
    story.title,
    story.description,
    JSON.stringify(story.acceptanceCriteria),
    story.priority,
    story.status,
    story.storyPoints,
    story.implementationNotes,
    story.testResults,
    JSON.stringify(story.filesCreated),
    JSON.stringify(story.filesModified),
    story.order,
    now,
    now
  );
  
  return { ...story, id, createdAt: now, updatedAt: now };
}

export function getStory(id: string): Story | null {
  const stmt = db.prepare('SELECT * FROM stories WHERE id = ?');
  const row = stmt.get(id) as any;
  return row ? mapStoryRow(row) : null;
}

export function getStoriesBySprint(sprintId: string): Story[] {
  const stmt = db.prepare('SELECT * FROM stories WHERE sprint_id = ? ORDER BY story_order ASC');
  const rows = stmt.all(sprintId) as any[];
  return rows.map(mapStoryRow);
}

export function getStoriesByProject(projectId: string): Story[] {
  const stmt = db.prepare('SELECT * FROM stories WHERE project_id = ? ORDER BY created_at ASC');
  const rows = stmt.all(projectId) as any[];
  return rows.map(mapStoryRow);
}

export function updateStory(id: string, updates: Partial<Story>): Story | null {
  const story = getStory(id);
  if (!story) return null;
  
  const updatedStory = { ...story, ...updates, updatedAt: new Date().toISOString() };
  
  const stmt = db.prepare(`
    UPDATE stories SET
      title = ?, description = ?, acceptance_criteria = ?, priority = ?,
      status = ?, story_points = ?, implementation_notes = ?, test_results = ?,
      files_created = ?, files_modified = ?, story_order = ?, updated_at = ?
    WHERE id = ?
  `);
  
  stmt.run(
    updatedStory.title,
    updatedStory.description,
    JSON.stringify(updatedStory.acceptanceCriteria),
    updatedStory.priority,
    updatedStory.status,
    updatedStory.storyPoints,
    updatedStory.implementationNotes,
    updatedStory.testResults,
    JSON.stringify(updatedStory.filesCreated),
    JSON.stringify(updatedStory.filesModified),
    updatedStory.order,
    updatedStory.updatedAt,
    id
  );
  
  return updatedStory;
}

function mapStoryRow(row: any): Story {
  return {
    id: row.id,
    sprintId: row.sprint_id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    acceptanceCriteria: JSON.parse(row.acceptance_criteria || '[]'),
    priority: row.priority,
    status: row.status as StoryStatus,
    storyPoints: row.story_points,
    implementationNotes: row.implementation_notes,
    testResults: row.test_results,
    filesCreated: JSON.parse(row.files_created || '[]'),
    filesModified: JSON.parse(row.files_modified || '[]'),
    order: row.story_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ============================================================================
// Agent Logs
// ============================================================================

export function createAgentLog(log: Omit<AgentLog, 'id' | 'createdAt'>): AgentLog {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT INTO agent_logs (
      id, project_id, sprint_id, story_id, agent_role, action,
      input, output, tokens_used, duration, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    log.projectId,
    log.sprintId,
    log.storyId,
    log.agentRole,
    log.action,
    log.input,
    log.output,
    log.tokensUsed,
    log.duration,
    now
  );
  
  return { ...log, id, createdAt: now };
}

export function getAgentLogsByProject(projectId: string, limit = 100): AgentLog[] {
  const stmt = db.prepare(`
    SELECT * FROM agent_logs WHERE project_id = ?
    ORDER BY created_at DESC LIMIT ?
  `);
  const rows = stmt.all(projectId, limit) as any[];
  return rows.map(mapAgentLogRow);
}

function mapAgentLogRow(row: any): AgentLog {
  return {
    id: row.id,
    projectId: row.project_id,
    sprintId: row.sprint_id,
    storyId: row.story_id,
    agentRole: row.agent_role,
    action: row.action,
    input: row.input,
    output: row.output,
    tokensUsed: row.tokens_used,
    duration: row.duration,
    createdAt: row.created_at,
  };
}

// ============================================================================
// Sprint Feedback
// ============================================================================

export function createSprintFeedback(feedback: Omit<SprintFeedback, 'id' | 'createdAt'>): SprintFeedback {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT INTO sprint_feedback (
      id, sprint_id, project_id, overall_rating, feedback,
      improvement_suggestions, new_feature_requests, bugs_found, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    feedback.sprintId,
    feedback.projectId,
    feedback.overallRating,
    feedback.feedback,
    JSON.stringify(feedback.improvementSuggestions),
    JSON.stringify(feedback.newFeatureRequests),
    JSON.stringify(feedback.bugsFound),
    now
  );
  
  return { ...feedback, id, createdAt: now };
}

export function getFeedbackByProject(projectId: string): SprintFeedback[] {
  const stmt = db.prepare('SELECT * FROM sprint_feedback WHERE project_id = ? ORDER BY created_at DESC');
  const rows = stmt.all(projectId) as any[];
  return rows.map(mapFeedbackRow);
}

function mapFeedbackRow(row: any): SprintFeedback {
  return {
    id: row.id,
    sprintId: row.sprint_id,
    projectId: row.project_id,
    overallRating: row.overall_rating,
    feedback: row.feedback,
    improvementSuggestions: JSON.parse(row.improvement_suggestions || '[]'),
    newFeatureRequests: JSON.parse(row.new_feature_requests || '[]'),
    bugsFound: JSON.parse(row.bugs_found || '[]'),
    createdAt: row.created_at,
  };
}

// ============================================================================
// Notifications
// ============================================================================

export function createNotification(notification: Omit<Notification, 'id' | 'createdAt'>): Notification {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT INTO notifications (id, type, title, message, project_id, read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    notification.type,
    notification.title,
    notification.message,
    notification.projectId,
    notification.read ? 1 : 0,
    now
  );
  
  return { ...notification, id, createdAt: now };
}

export function getUnreadNotifications(): Notification[] {
  const stmt = db.prepare('SELECT * FROM notifications WHERE read = 0 ORDER BY created_at DESC');
  const rows = stmt.all() as any[];
  return rows.map(mapNotificationRow);
}

export function getAllNotifications(limit = 50): Notification[] {
  const stmt = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT ?');
  const rows = stmt.all(limit) as any[];
  return rows.map(mapNotificationRow);
}

export function markNotificationRead(id: string): boolean {
  const stmt = db.prepare('UPDATE notifications SET read = 1 WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

export function markAllNotificationsRead(): void {
  db.prepare('UPDATE notifications SET read = 1').run();
}

function mapNotificationRow(row: any): Notification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    projectId: row.project_id,
    read: Boolean(row.read),
    createdAt: row.created_at,
  };
}

// ============================================================================
// Agent State (for persistence across restarts)
// ============================================================================

export interface AgentState {
  id: string;
  projectId: string;
  currentPhase: string;
  currentStoryId: string | null;
  stateData: Record<string, any>;
  updatedAt: string;
}

export function saveAgentState(projectId: string, phase: string, storyId: string | null, data: Record<string, any>): void {
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO agent_state (id, project_id, current_phase, current_story_id, state_data, updated_at)
    VALUES (
      COALESCE((SELECT id FROM agent_state WHERE project_id = ?), ?),
      ?, ?, ?, ?, ?
    )
  `);
  
  stmt.run(projectId, id, projectId, phase, storyId, JSON.stringify(data), now);
}

export function getAgentState(projectId: string): AgentState | null {
  const stmt = db.prepare('SELECT * FROM agent_state WHERE project_id = ?');
  const row = stmt.get(projectId) as any;
  
  if (!row) return null;
  
  return {
    id: row.id,
    projectId: row.project_id,
    currentPhase: row.current_phase,
    currentStoryId: row.current_story_id,
    stateData: JSON.parse(row.state_data || '{}'),
    updatedAt: row.updated_at,
  };
}

export function deleteAgentState(projectId: string): void {
  db.prepare('DELETE FROM agent_state WHERE project_id = ?').run(projectId);
}

// ============================================================================
// Configuration
// ============================================================================

export function getConfig(key: string): string | null {
  const stmt = db.prepare('SELECT value FROM config WHERE key = ?');
  const row = stmt.get(key) as any;
  return row ? row.value : null;
}

export function setConfig(key: string, value: string): void {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO config (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
  `);
  stmt.run(key, value);
}

// ============================================================================
// Dashboard Statistics
// ============================================================================

export function getDashboardStats(): DashboardStats {
  const totalProjects = (db.prepare('SELECT COUNT(*) as count FROM projects').get() as any).count;
  const activeProjects = (db.prepare('SELECT COUNT(*) as count FROM projects WHERE is_running = 1').get() as any).count;
  const completedSprints = (db.prepare("SELECT COUNT(*) as count FROM sprints WHERE status = 'completed'").get() as any).count;
  const storiesCompleted = (db.prepare("SELECT COUNT(*) as count FROM stories WHERE status = 'done'").get() as any).count;
  
  const projectsByStatus: Record<string, number> = {};
  const statusRows = db.prepare('SELECT status, COUNT(*) as count FROM projects GROUP BY status').all() as any[];
  statusRows.forEach(row => {
    projectsByStatus[row.status] = row.count;
  });
  
  const projectsByType: Record<string, number> = {};
  const typeRows = db.prepare('SELECT type, COUNT(*) as count FROM projects GROUP BY type').all() as any[];
  typeRows.forEach(row => {
    projectsByType[row.type] = row.count;
  });
  
  return {
    totalProjects,
    activeProjects,
    completedSprints,
    storiesCompleted,
    projectsByStatus: projectsByStatus as any,
    projectsByType: projectsByType as any,
  };
}
