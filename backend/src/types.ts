// Re-export shared types for backend use
export type {
  Project,
  ProjectStatus,
  ProjectType,
  TechStack,
  Sprint,
  SprintStatus,
  Story,
  StoryStatus,
  StoryPriority,
  AgentLog,
  AgentRole,
  SprintFeedback,
  Notification,
  DashboardStats,
  ApiResponse,
  CreateProjectRequest,
  SubmitFeedbackRequest,
  OllamaConfig,
  AgileTeamConfig,
} from '../../shared/src';

export { DEFAULT_CONFIG } from '../../shared/src';
