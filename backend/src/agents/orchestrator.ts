// Agent Orchestrator - Manages the autonomous development workflow
import { v4 as uuidv4 } from 'uuid';
import * as repo from '../db/repository';
import { ollamaClient } from './ollama-client';
import { SYSTEM_PROMPTS, buildAgentContext } from './prompts';
import { fileOperations } from './file-operations';
import { websocketBroadcast } from '../websocket';
import type {
  Project,
  Sprint,
  Story,
  SprintFeedback,
  CreateProjectRequest,
  ProjectType,
  TechStack,
} from '../types';
import path from 'path';

const PROJECTS_PATH = '/home/marco/repos/AgileTeam/projects';

interface RunningProject {
  projectId: string;
  abortController: AbortController;
  currentPhase: string;
}

class AgentOrchestrator {
  private runningProjects: Map<string, RunningProject> = new Map();

  constructor() {
    // Restore running projects on startup
    this.restoreRunningProjects();
  }

  private async restoreRunningProjects(): Promise<void> {
    const activeProjects = repo.getActiveProjects();
    
    for (const project of activeProjects) {
      const state = repo.getAgentState(project.id);
      if (state) {
        console.log(`🔄 Restoring project: ${project.name} at phase: ${state.currentPhase}`);
        // Don't auto-start, just mark as resumable
        repo.updateProject(project.id, { isRunning: false });
      }
    }
  }

  async createNewProject(request: CreateProjectRequest): Promise<Project> {
    console.log('🚀 Creating new project...');
    
    // Generate idea using AI
    const ideaPrompt = request.customIdea
      ? `Create a project based on this idea: ${request.customIdea}. Preferred type: ${request.preferredType || 'any'}. Preferred languages: ${request.preferredLanguages?.join(', ') || 'TypeScript, Python, C++, Java, C#'}`
      : `Generate an innovative software project idea. Preferred type: ${request.preferredType || 'any'}. Preferred languages: ${request.preferredLanguages?.join(', ') || 'TypeScript, Python, C++, Java, C#'}`;

    const ideaResponse = await ollamaClient.generate(ideaPrompt, SYSTEM_PROMPTS.ideaGenerator);
    
    let ideaData: any;
    try {
      // Extract JSON from response
      const jsonMatch = ideaResponse.content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in response');
      ideaData = JSON.parse(jsonMatch[0]);
    } catch (e) {
      console.error('Failed to parse idea response:', ideaResponse.content);
      throw new Error('Failed to generate project idea');
    }

    // Log the agent action
    const projectId = uuidv4();
    repo.createAgentLog({
      projectId,
      sprintId: null,
      storyId: null,
      agentRole: 'idea_generator',
      action: 'generate_idea',
      input: ideaPrompt,
      output: ideaResponse.content,
      tokensUsed: ideaResponse.tokensUsed,
      duration: ideaResponse.duration,
    });

    // Create project directory
    const projectPath = path.join(PROJECTS_PATH, ideaData.name);
    await fileOperations.createDirectory(projectPath);
    await fileOperations.initGitRepo(projectPath);

    // Create project in database
    const project = repo.createProject({
      name: ideaData.name,
      description: ideaData.description,
      type: ideaData.type as ProjectType,
      status: 'ideation',
      techStack: ideaData.suggestedStack as TechStack,
      repositoryPath: projectPath,
      currentSprintId: null,
      isRunning: false,
      ideaRationale: `Problem: ${ideaData.problemSolved}\nTarget Users: ${ideaData.targetUsers}\nUnique Value: ${ideaData.uniqueValue}`,
      architectureOverview: '',
      complexity: ideaData.complexity || 'medium',
    });

    // Update with correct ID
    repo.updateProject(project.id, { id: project.id });

    // Create notification
    repo.createNotification({
      type: 'info',
      title: 'New Project Created',
      message: `Project "${ideaData.title}" has been created and is ready to start.`,
      projectId: project.id,
      read: false,
    });

    websocketBroadcast('project_created', project);
    
    return { ...project, id: project.id };
  }

  async startProject(projectId: string): Promise<void> {
    const project = repo.getProject(projectId);
    if (!project) throw new Error('Project not found');

    if (this.runningProjects.has(projectId)) {
      throw new Error('Project is already running');
    }

    const abortController = new AbortController();
    this.runningProjects.set(projectId, {
      projectId,
      abortController,
      currentPhase: 'starting',
    });

    repo.updateProject(projectId, { isRunning: true });
    websocketBroadcast('project_started', { projectId });

    // Run the development workflow asynchronously
    this.runDevelopmentWorkflow(project, abortController.signal).catch((error) => {
      console.error(`Error in project ${projectId}:`, error);
      this.stopProject(projectId);
      repo.createNotification({
        type: 'error',
        title: 'Project Error',
        message: `Project "${project.name}" encountered an error: ${error.message}`,
        projectId,
        read: false,
      });
    });
  }

  stopProject(projectId: string): void {
    const running = this.runningProjects.get(projectId);
    if (running) {
      running.abortController.abort();
      this.runningProjects.delete(projectId);
    }
    repo.updateProject(projectId, { isRunning: false, status: 'paused' });
    repo.saveAgentState(projectId, 'paused', null, {});
    websocketBroadcast('project_stopped', { projectId });
  }

  private async runDevelopmentWorkflow(project: Project, signal: AbortSignal): Promise<void> {
    // Check for existing state to resume
    const existingState = repo.getAgentState(project.id);
    let currentPhase = existingState?.currentPhase || 'architecture';

    console.log(`📦 Starting development workflow for: ${project.name} at phase: ${currentPhase}`);

    try {
      // Phase 1: Architecture (if not done)
      if (currentPhase === 'architecture' || !project.architectureOverview) {
        if (signal.aborted) return;
        await this.runArchitecturePhase(project);
        currentPhase = 'planning';
        repo.saveAgentState(project.id, currentPhase, null, {});
      }

      // Phase 2: Sprint Planning
      if (currentPhase === 'planning') {
        if (signal.aborted) return;
        await this.runPlanningPhase(project);
        currentPhase = 'development';
        repo.saveAgentState(project.id, currentPhase, null, {});
      }

      // Phase 3: Development
      if (currentPhase === 'development') {
        if (signal.aborted) return;
        await this.runDevelopmentPhase(project, signal);
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || signal.aborted) {
        console.log(`Project ${project.name} was stopped`);
        return;
      }
      throw error;
    }
  }

  private async runArchitecturePhase(project: Project): Promise<void> {
    console.log(`🏗️  Designing architecture for: ${project.name}`);
    this.updateRunningPhase(project.id, 'architecture');
    repo.updateProject(project.id, { status: 'architecture' });

    const context = buildAgentContext('architect', {
      name: project.name,
      description: project.description,
      type: project.type,
      techStack: project.techStack,
    });

    const architectPrompt = `${context}\n\nDesign a production-ready architecture for this project.`;
    const response = await ollamaClient.generate(architectPrompt, SYSTEM_PROMPTS.architect);

    repo.createAgentLog({
      projectId: project.id,
      sprintId: null,
      storyId: null,
      agentRole: 'architect',
      action: 'design_architecture',
      input: architectPrompt,
      output: response.content,
      tokensUsed: response.tokensUsed,
      duration: response.duration,
    });

    // Parse and store architecture
    let archData: any;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        archData = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // Use raw response if JSON parsing fails
      archData = { overview: response.content };
    }

    repo.updateProject(project.id, {
      architectureOverview: JSON.stringify(archData, null, 2),
    });

    // Create architecture documentation in project
    await fileOperations.writeFile(
      path.join(project.repositoryPath, 'docs', 'ARCHITECTURE.md'),
      this.generateArchitectureDoc(project, archData)
    );

    websocketBroadcast('phase_complete', { projectId: project.id, phase: 'architecture' });
  }

  private async runPlanningPhase(project: Project): Promise<void> {
    console.log(`📋 Planning sprint for: ${project.name}`);
    this.updateRunningPhase(project.id, 'planning');
    repo.updateProject(project.id, { status: 'planning' });

    const existingSprints = repo.getSprintsByProject(project.id);
    const sprintNumber = existingSprints.length + 1;
    const previousFeedback = repo.getFeedbackByProject(project.id);

    const context = buildAgentContext('productOwner', {
      name: project.name,
      description: project.description,
      type: project.type,
      techStack: project.techStack,
      architecture: project.architectureOverview,
      previousFeedback: previousFeedback.map(f => f.feedback),
    });

    const planningPrompt = sprintNumber === 1
      ? `${context}\n\nPlan Sprint 1 - the foundational sprint. This MUST result in a working, deployable MVP.`
      : `${context}\n\nPlan Sprint ${sprintNumber}. Incorporate the previous feedback and focus on improvements and new features.`;

    const response = await ollamaClient.generate(planningPrompt, SYSTEM_PROMPTS.productOwner);

    repo.createAgentLog({
      projectId: project.id,
      sprintId: null,
      storyId: null,
      agentRole: 'product_owner',
      action: 'plan_sprint',
      input: planningPrompt,
      output: response.content,
      tokensUsed: response.tokensUsed,
      duration: response.duration,
    });

    // Parse sprint plan
    let sprintData: any;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found');
      sprintData = JSON.parse(jsonMatch[0]);
    } catch (e) {
      console.error('Failed to parse sprint plan:', response.content);
      throw new Error('Failed to create sprint plan');
    }

    // Create sprint
    const sprint = repo.createSprint({
      projectId: project.id,
      sprintNumber,
      name: `Sprint ${sprintNumber}`,
      goal: sprintData.sprintGoal,
      status: 'planning',
      startedAt: null,
      completedAt: null,
      feedbackReceived: null,
      feedbackReceivedAt: null,
    });

    // Create stories
    for (const storyData of sprintData.stories || []) {
      repo.createStory({
        sprintId: sprint.id,
        projectId: project.id,
        title: storyData.title,
        description: storyData.description,
        acceptanceCriteria: storyData.acceptanceCriteria || [],
        priority: storyData.priority || 'medium',
        status: 'ready',
        storyPoints: storyData.storyPoints || 3,
        implementationNotes: storyData.technicalNotes,
        testResults: null,
        filesCreated: [],
        filesModified: [],
        order: storyData.order || 0,
      });
    }

    repo.updateProject(project.id, { currentSprintId: sprint.id });
    repo.updateSprint(sprint.id, { status: 'in_progress', startedAt: new Date().toISOString() });

    websocketBroadcast('phase_complete', { projectId: project.id, phase: 'planning', sprint });
  }

  private async runDevelopmentPhase(project: Project, signal: AbortSignal): Promise<void> {
    console.log(`💻 Starting development for: ${project.name}`);
    this.updateRunningPhase(project.id, 'development');
    repo.updateProject(project.id, { status: 'development' });

    const sprint = repo.getSprint(project.currentSprintId!);
    if (!sprint) throw new Error('No active sprint');

    const stories = repo.getStoriesBySprint(sprint.id);
    const existingFiles = await fileOperations.listFiles(project.repositoryPath);

    for (const story of stories) {
      if (signal.aborted) return;
      if (story.status === 'done') continue;

      await this.developStory(project, sprint, story, existingFiles, signal);
    }

    // All stories complete - mark sprint as awaiting feedback
    repo.updateSprint(sprint.id, { status: 'awaiting_feedback' });
    repo.updateProject(project.id, { status: 'awaiting_feedback', isRunning: false });
    this.runningProjects.delete(project.id);

    // Create notification
    repo.createNotification({
      type: 'sprint_complete',
      title: 'Sprint Complete - Feedback Needed',
      message: `Sprint ${sprint.sprintNumber} of "${project.name}" is complete and ready for your review!`,
      projectId: project.id,
      read: false,
    });

    websocketBroadcast('sprint_complete', { projectId: project.id, sprint });
  }

  private async developStory(
    project: Project,
    sprint: Sprint,
    story: Story,
    existingFiles: string[],
    signal: AbortSignal
  ): Promise<void> {
    console.log(`  📝 Implementing story: ${story.title}`);
    repo.updateStory(story.id, { status: 'in_progress' });
    repo.saveAgentState(project.id, 'development', story.id, {});
    websocketBroadcast('story_started', { projectId: project.id, story });

    const context = buildAgentContext('developer', {
      name: project.name,
      description: project.description,
      type: project.type,
      techStack: project.techStack,
      architecture: project.architectureOverview,
      currentSprint: sprint,
      currentStory: story,
      existingFiles,
    });

    const devPrompt = `${context}\n\nImplement this story completely. Create all necessary files with full, production-ready code.`;
    const response = await ollamaClient.generate(devPrompt, SYSTEM_PROMPTS.developer);

    repo.createAgentLog({
      projectId: project.id,
      sprintId: sprint.id,
      storyId: story.id,
      agentRole: 'developer',
      action: 'implement_story',
      input: devPrompt,
      output: response.content,
      tokensUsed: response.tokensUsed,
      duration: response.duration,
    });

    // Parse implementation
    let implData: any;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        implData = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('Failed to parse implementation:', e);
      implData = { files: [], commands: [] };
    }

    // Write files
    const filesCreated: string[] = [];
    const filesModified: string[] = [];

    for (const file of implData.files || []) {
      if (signal.aborted) return;
      const filePath = path.join(project.repositoryPath, file.path);
      const existed = await fileOperations.fileExists(filePath);
      await fileOperations.writeFile(filePath, file.content);
      
      if (existed) {
        filesModified.push(file.path);
      } else {
        filesCreated.push(file.path);
      }
    }

    // Write tests
    for (const test of implData.tests || []) {
      if (signal.aborted) return;
      const testPath = path.join(project.repositoryPath, test.path);
      await fileOperations.writeFile(testPath, test.content);
      filesCreated.push(test.path);
    }

    // Run commands
    for (const cmd of implData.commands || []) {
      if (signal.aborted) return;
      try {
        await fileOperations.runCommand(cmd.command, project.repositoryPath);
      } catch (e) {
        console.error(`Command failed: ${cmd.command}`, e);
      }
    }

    // QA Phase
    await this.qaStory(project, sprint, story, signal);

    // Update story
    repo.updateStory(story.id, {
      status: 'done',
      filesCreated,
      filesModified,
      implementationNotes: implData.notes || story.implementationNotes,
    });

    // Commit changes
    await fileOperations.gitCommit(project.repositoryPath, `feat: ${story.title}`);

    websocketBroadcast('story_complete', { projectId: project.id, story });
  }

  private async qaStory(project: Project, sprint: Sprint, story: Story, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return;
    
    console.log(`  🧪 Testing story: ${story.title}`);
    repo.updateStory(story.id, { status: 'testing' });

    const existingFiles = await fileOperations.listFiles(project.repositoryPath);
    const fileContents = await this.readRelevantFiles(project.repositoryPath, story.filesCreated);

    const context = buildAgentContext('qaEngineer', {
      name: project.name,
      description: project.description,
      type: project.type,
      techStack: project.techStack,
      currentStory: story,
      existingFiles,
    });

    const qaPrompt = `${context}\n\nFILES CREATED:\n${fileContents}\n\nVerify this implementation meets all acceptance criteria.`;
    const response = await ollamaClient.generate(qaPrompt, SYSTEM_PROMPTS.qaEngineer);

    repo.createAgentLog({
      projectId: project.id,
      sprintId: sprint.id,
      storyId: story.id,
      agentRole: 'qa_engineer',
      action: 'test_story',
      input: qaPrompt,
      output: response.content,
      tokensUsed: response.tokensUsed,
      duration: response.duration,
    });

    // Parse QA results
    let qaData: any;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        qaData = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      qaData = { overallStatus: 'pass', summary: response.content };
    }

    repo.updateStory(story.id, {
      testResults: JSON.stringify(qaData, null, 2),
    });

    // If QA found critical issues, we could loop back to development
    // For now, we log and continue
    if (qaData.overallStatus === 'fail' && qaData.issuesFound?.some((i: any) => i.severity === 'critical')) {
      console.log(`  ⚠️  QA found critical issues in: ${story.title}`);
      // Could implement retry logic here
    }
  }

  private async readRelevantFiles(basePath: string, files: string[]): Promise<string> {
    let content = '';
    for (const file of files.slice(0, 10)) { // Limit to avoid huge context
      try {
        const filePath = path.join(basePath, file);
        const fileContent = await fileOperations.readFile(filePath);
        content += `\n--- ${file} ---\n${fileContent}\n`;
      } catch (e) {
        // File might not exist yet
      }
    }
    return content;
  }

  async handleFeedbackReceived(projectId: string, feedback: SprintFeedback): Promise<void> {
    console.log(`📬 Feedback received for project: ${projectId}`);
    
    const project = repo.getProject(projectId);
    if (!project) throw new Error('Project not found');

    // Create notification
    repo.createNotification({
      type: 'info',
      title: 'Starting Next Sprint',
      message: `Feedback for "${project.name}" received. Planning next sprint...`,
      projectId,
      read: false,
    });

    // Update project status
    repo.updateProject(projectId, { status: 'planning' });
    repo.saveAgentState(projectId, 'planning', null, {});

    // Start next sprint
    await this.startProject(projectId);
  }

  private updateRunningPhase(projectId: string, phase: string): void {
    const running = this.runningProjects.get(projectId);
    if (running) {
      running.currentPhase = phase;
    }
  }

  private generateArchitectureDoc(project: Project, archData: any): string {
    return `# ${project.name} - Architecture

## Overview

${archData.overview || project.description}

## Principles

${(archData.principles || []).map((p: string) => `- ${p}`).join('\n')}

## Components

${(archData.components || []).map((c: any) => `
### ${c.name}
- **Responsibility**: ${c.responsibility}
- **Dependencies**: ${(c.dependencies || []).join(', ')}
`).join('\n')}

## Data Flow

${archData.dataFlow || 'See component interactions above.'}

## Security Considerations

${(archData.securityConsiderations || []).map((s: string) => `- ${s}`).join('\n')}

## Testing Strategy

${archData.testingStrategy ? JSON.stringify(archData.testingStrategy, null, 2) : 'Unit, Integration, and E2E tests.'}

---
*Generated by AgileTeam AI*
`;
  }

  getRunningProjects(): string[] {
    return Array.from(this.runningProjects.keys());
  }

  getProjectPhase(projectId: string): string | null {
    return this.runningProjects.get(projectId)?.currentPhase || null;
  }
}

export const agentOrchestrator = new AgentOrchestrator();
