// API client for backend communication

const API_BASE = '/api';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Request failed');
  }

  return data.data;
}

// Projects
export const projectsApi = {
  getAll: () => request<Project[]>('/projects'),
  getActive: () => request<Project[]>('/projects/active'),
  getById: (id: string) => request<Project>(`/projects/${id}`),
  create: (data?: CreateProjectRequest) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(data || {}) }),
  start: (id: string) =>
    request<Project>(`/projects/${id}/start`, { method: 'POST' }),
  stop: (id: string) =>
    request<Project>(`/projects/${id}/stop`, { method: 'POST' }),
  delete: (id: string) =>
    request<void>(`/projects/${id}`, { method: 'DELETE' }),
};

// Sprints
export const sprintsApi = {
  getByProject: (projectId: string) =>
    request<Sprint[]>(`/projects/${projectId}/sprints`),
  getById: (id: string) => request<Sprint>(`/sprints/${id}`),
};

// Stories
export const storiesApi = {
  getBySprint: (sprintId: string) =>
    request<Story[]>(`/sprints/${sprintId}/stories`),
  getByProject: (projectId: string) =>
    request<Story[]>(`/projects/${projectId}/stories`),
  getById: (id: string) => request<Story>(`/stories/${id}`),
};

// Feedback
export const feedbackApi = {
  submit: (sprintId: string, data: SubmitFeedbackRequest) =>
    request<SprintFeedback>(`/sprints/${sprintId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getByProject: (projectId: string) =>
    request<SprintFeedback[]>(`/projects/${projectId}/feedback`),
};

// Agent Logs
export const logsApi = {
  getByProject: (projectId: string, limit = 100) =>
    request<AgentLog[]>(`/projects/${projectId}/logs?limit=${limit}`),
};

// Notifications
export const notificationsApi = {
  getAll: () => request<Notification[]>('/notifications'),
  getUnread: () => request<Notification[]>('/notifications?unread=true'),
  markRead: (id: string) =>
    request<void>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () =>
    request<void>('/notifications/read-all', { method: 'POST' }),
};

// Dashboard
export const dashboardApi = {
  getStats: () => request<DashboardStats>('/dashboard/stats'),
};

// Health
export const healthApi = {
  check: () => request<HealthStatus>('/health'),
};

// Types
export interface Project {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  techStack: {
    languages: string[];
    frameworks: string[];
    databases: string[];
    tools: string[];
  };
  repositoryPath: string;
  createdAt: string;
  updatedAt: string;
  currentSprintId: string | null;
  isRunning: boolean;
  ideaRationale: string;
  architectureOverview: string;
  complexity: string;
}

export interface Sprint {
  id: string;
  projectId: string;
  sprintNumber: number;
  name: string;
  goal: string;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  feedbackReceived: string | null;
  feedbackReceivedAt: string | null;
}

export interface Story {
  id: string;
  sprintId: string;
  projectId: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  priority: string;
  status: string;
  storyPoints: number;
  implementationNotes: string | null;
  testResults: string | null;
  filesCreated: string[];
  filesModified: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentLog {
  id: string;
  projectId: string;
  sprintId: string | null;
  storyId: string | null;
  agentRole: string;
  action: string;
  input: string;
  output: string;
  tokensUsed: number;
  duration: number;
  createdAt: string;
}

export interface SprintFeedback {
  id: string;
  sprintId: string;
  projectId: string;
  overallRating: number;
  feedback: string;
  improvementSuggestions: string[];
  newFeatureRequests: string[];
  bugsFound: string[];
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  projectId: string | null;
  read: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedSprints: number;
  storiesCompleted: number;
  projectsByStatus: Record<string, number>;
  projectsByType: Record<string, number>;
}

export interface HealthStatus {
  status: string;
  ollama: string;
  activeProjects: number;
  timestamp: string;
}

export interface CreateProjectRequest {
  customIdea?: string;
  preferredType?: string;
  preferredLanguages?: string[];
}

export interface SubmitFeedbackRequest {
  overallRating: number;
  feedback: string;
  improvementSuggestions: string[];
  newFeatureRequests: string[];
  bugsFound: string[];
}
