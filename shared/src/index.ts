// Shared types for AgileTeam system

// ============================================================================
// Project Types
// ============================================================================

export type ProjectStatus = 
  | 'ideation'
  | 'architecture'
  | 'planning'
  | 'development'
  | 'testing'
  | 'review'
  | 'awaiting_feedback'
  | 'paused'
  | 'completed';

export type ProjectType = 
  | 'web-fullstack'
  | 'web-frontend'
  | 'web-backend'
  | 'api'
  | 'microservice'
  | 'cli-tool'
  | 'library'
  | 'desktop-app';

export type TechStack = {
  languages: string[];
  frameworks: string[];
  databases: string[];
  tools: string[];
};

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  status: ProjectStatus;
  techStack: TechStack;
  repositoryPath: string;
  createdAt: string;
  updatedAt: string;
  currentSprintId: string | null;
  isRunning: boolean;
  ideaRationale: string;
  architectureOverview: string;
  complexity: 'small' | 'medium' | 'large';
}

// ============================================================================
// Sprint Types
// ============================================================================

export type SprintStatus = 
  | 'planning'
  | 'in_progress'
  | 'testing'
  | 'awaiting_feedback'
  | 'completed';

export interface Sprint {
  id: string;
  projectId: string;
  sprintNumber: number;
  name: string;
  goal: string;
  status: SprintStatus;
  startedAt: string | null;
  completedAt: string | null;
  feedbackReceived: string | null;
  feedbackReceivedAt: string | null;
}

// ============================================================================
// Story Types
// ============================================================================

export type StoryStatus = 
  | 'backlog'
  | 'ready'
  | 'in_progress'
  | 'code_review'
  | 'testing'
  | 'done'
  | 'blocked';

export type StoryPriority = 'critical' | 'high' | 'medium' | 'low';

export interface Story {
  id: string;
  sprintId: string;
  projectId: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  priority: StoryPriority;
  status: StoryStatus;
  storyPoints: number;
  implementationNotes: string | null;
  testResults: string | null;
  filesCreated: string[];
  filesModified: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Agent Types
// ============================================================================

export type AgentRole = 
  | 'idea_generator'
  | 'architect'
  | 'product_owner'
  | 'developer'
  | 'qa_engineer'
  | 'tech_lead';

export interface AgentLog {
  id: string;
  projectId: string;
  sprintId: string | null;
  storyId: string | null;
  agentRole: AgentRole;
  action: string;
  input: string;
  output: string;
  tokensUsed: number;
  duration: number;
  createdAt: string;
}

// ============================================================================
// Feedback Types
// ============================================================================

export interface SprintFeedback {
  id: string;
  sprintId: string;
  projectId: string;
  overallRating: number; // 1-5
  feedback: string;
  improvementSuggestions: string[];
  newFeatureRequests: string[];
  bugsFound: string[];
  createdAt: string;
}

// ============================================================================
// Dashboard Types
// ============================================================================

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedSprints: number;
  storiesCompleted: number;
  projectsByStatus: Record<ProjectStatus, number>;
  projectsByType: Record<ProjectType, number>;
}

export interface Notification {
  id: string;
  type: 'sprint_complete' | 'story_complete' | 'error' | 'info';
  title: string;
  message: string;
  projectId: string | null;
  read: boolean;
  createdAt: string;
}

// ============================================================================
// API Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CreateProjectRequest {
  customIdea?: string; // Optional - if not provided, AI generates idea
  preferredType?: ProjectType;
  preferredLanguages?: string[];
}

export interface SubmitFeedbackRequest {
  sprintId: string;
  overallRating: number;
  feedback: string;
  improvementSuggestions: string[];
  newFeatureRequests: string[];
  bugsFound: string[];
}

// ============================================================================
// Configuration Types
// ============================================================================

export interface OllamaConfig {
  baseUrl: string;
  model: string;
  contextLength: number;
  temperature: number;
}

export interface AgileTeamConfig {
  ollama: OllamaConfig;
  projectsPath: string;
  maxConcurrentProjects: number;
  sprintDurationDays: number;
  storiesPerSprint: number;
}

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
