import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  projectsApi,
  sprintsApi,
  storiesApi,
  feedbackApi,
  logsApi,
  type Story,
  type Sprint,
  type AgentLog,
} from '../lib/api';
import {
  ArrowLeft,
  Play,
  Pause,
  GitBranch,
  FileCode,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  Terminal,
  Star,
  Send,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow, format } from 'date-fns';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'stories' | 'logs' | 'feedback'>('overview');
  const [expandedStory, setExpandedStory] = useState<string | null>(null);

  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
    refetchInterval: 5000,
  });

  const { data: sprints = [] } = useQuery({
    queryKey: ['sprints', id],
    queryFn: () => sprintsApi.getByProject(id!),
    enabled: !!id,
  });

  const currentSprint = sprints.find((s) => s.id === project?.currentSprintId);

  const { data: stories = [] } = useQuery({
    queryKey: ['stories', currentSprint?.id],
    queryFn: () => storiesApi.getBySprint(currentSprint!.id),
    enabled: !!currentSprint?.id,
    refetchInterval: 3000,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['logs', id],
    queryFn: () => logsApi.getByProject(id!, 50),
    enabled: !!id,
  });

  const { data: feedback = [] } = useQuery({
    queryKey: ['feedback', id],
    queryFn: () => feedbackApi.getByProject(id!),
    enabled: !!id,
  });

  const startMutation = useMutation({
    mutationFn: () => projectsApi.start(id!),
    onSuccess: () => {
      toast.success('Project started');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => projectsApi.stop(id!),
    onSuccess: () => {
      toast.success('Project stopped');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
  });

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center">
        <h2 className="text-xl font-semibold">Project not found</h2>
        <Link to="/projects" className="mt-4 text-primary-400 hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    ideation: 'bg-purple-500',
    architecture: 'bg-blue-500',
    planning: 'bg-cyan-500',
    development: 'bg-yellow-500',
    testing: 'bg-orange-500',
    review: 'bg-pink-500',
    awaiting_feedback: 'bg-primary-500',
    paused: 'bg-gray-500',
    completed: 'bg-green-500',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link
            to="/projects"
            className="mb-2 inline-flex items-center gap-1 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to projects
          </Link>
          <h1 className="text-3xl font-bold">{project.name}</h1>
          <p className="mt-1 text-gray-400">{project.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span
              className={clsx(
                'rounded-full px-3 py-1 text-sm font-medium',
                statusColors[project.status]
              )}
            >
              {project.status.replace('_', ' ')}
            </span>
            <span className="rounded bg-gray-700 px-2 py-1 text-sm">
              {project.type}
            </span>
            {project.isRunning && (
              <span className="flex items-center gap-1 text-sm text-green-400">
                <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                Running
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {project.isRunning ? (
            <button
              onClick={() => stopMutation.mutate()}
              className="flex items-center gap-2 rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600"
            >
              <Pause size={20} />
              Stop
            </button>
          ) : project.status !== 'completed' ? (
            <button
              onClick={() => startMutation.mutate()}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 hover:bg-green-700"
            >
              <Play size={20} />
              Start
            </button>
          ) : null}
          <button
            onClick={() => {
              // Open project folder - in real app would use file:// protocol
              toast.success(`Project at: ${project.repositoryPath}`);
            }}
            className="flex items-center gap-2 rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600"
          >
            <FolderOpen size={20} />
            Open Folder
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-700">
        <nav className="flex gap-4">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'stories', label: 'Stories' },
            { id: 'logs', label: 'Agent Logs' },
            { id: 'feedback', label: 'Feedback' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={clsx(
                'border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-500'
                  : 'border-transparent text-gray-400 hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <OverviewTab project={project} currentSprint={currentSprint} stories={stories} />
      )}
      {activeTab === 'stories' && (
        <StoriesTab
          stories={stories}
          expandedStory={expandedStory}
          setExpandedStory={setExpandedStory}
        />
      )}
      {activeTab === 'logs' && <LogsTab logs={logs} />}
      {activeTab === 'feedback' && (
        <FeedbackTab
          projectId={project.id}
          currentSprint={currentSprint}
          feedback={feedback}
          isAwaitingFeedback={project.status === 'awaiting_feedback'}
        />
      )}
    </div>
  );
}

function OverviewTab({
  project,
  currentSprint,
  stories,
}: {
  project: any;
  currentSprint?: Sprint;
  stories: Story[];
}) {
  const completedStories = stories.filter((s) => s.status === 'done').length;
  const progress = stories.length > 0 ? (completedStories / stories.length) * 100 : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main Info */}
      <div className="space-y-6 lg:col-span-2">
        {/* Current Sprint */}
        {currentSprint && (
          <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
            <h3 className="text-lg font-semibold">Current Sprint</h3>
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{currentSprint.name}</span>
                <span className="text-sm text-gray-400">
                  {completedStories}/{stories.length} stories
                </span>
              </div>
              <p className="mt-2 text-sm text-gray-400">{currentSprint.goal}</p>
              <div className="mt-4">
                <div className="h-2 overflow-hidden rounded-full bg-gray-700">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tech Stack */}
        <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
          <h3 className="text-lg font-semibold">Tech Stack</h3>
          <div className="mt-4 space-y-3">
            {project.techStack.languages.length > 0 && (
              <div>
                <span className="text-sm text-gray-400">Languages</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {project.techStack.languages.map((lang: string) => (
                    <span
                      key={lang}
                      className="rounded-full bg-blue-500/20 px-3 py-1 text-sm text-blue-400"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {project.techStack.frameworks.length > 0 && (
              <div>
                <span className="text-sm text-gray-400">Frameworks</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {project.techStack.frameworks.map((fw: string) => (
                    <span
                      key={fw}
                      className="rounded-full bg-green-500/20 px-3 py-1 text-sm text-green-400"
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Architecture Overview */}
        {project.architectureOverview && (
          <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
            <h3 className="text-lg font-semibold">Architecture</h3>
            <pre className="mt-4 max-h-96 overflow-auto rounded-lg bg-gray-900 p-4 text-sm">
              {project.architectureOverview}
            </pre>
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        {/* Project Info */}
        <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
          <h3 className="text-lg font-semibold">Project Info</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-gray-400">Complexity</dt>
              <dd className="capitalize">{project.complexity}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Created</dt>
              <dd>{format(new Date(project.createdAt), 'PPP')}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Last Updated</dt>
              <dd>
                {formatDistanceToNow(new Date(project.updatedAt), {
                  addSuffix: true,
                })}
              </dd>
            </div>
            <div>
              <dt className="text-gray-400">Path</dt>
              <dd className="break-all font-mono text-xs">
                {project.repositoryPath}
              </dd>
            </div>
          </dl>
        </div>

        {/* Idea Rationale */}
        {project.ideaRationale && (
          <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
            <h3 className="text-lg font-semibold">Idea Rationale</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-400">
              {project.ideaRationale}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function StoriesTab({
  stories,
  expandedStory,
  setExpandedStory,
}: {
  stories: Story[];
  expandedStory: string | null;
  setExpandedStory: (id: string | null) => void;
}) {
  const storyStatusIcons: Record<string, any> = {
    backlog: Circle,
    ready: Circle,
    in_progress: Clock,
    code_review: FileCode,
    testing: AlertCircle,
    done: CheckCircle2,
    blocked: AlertCircle,
  };

  const storyStatusColors: Record<string, string> = {
    backlog: 'text-gray-400',
    ready: 'text-blue-400',
    in_progress: 'text-yellow-400',
    code_review: 'text-purple-400',
    testing: 'text-orange-400',
    done: 'text-green-400',
    blocked: 'text-red-400',
  };

  if (stories.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-600 p-12 text-center">
        <FileCode className="mx-auto h-12 w-12 text-gray-500" />
        <h3 className="mt-4 text-lg font-medium">No stories yet</h3>
        <p className="mt-2 text-gray-400">
          Stories will appear here once sprint planning is complete.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {stories.map((story) => {
        const StatusIcon = storyStatusIcons[story.status] || Circle;
        const isExpanded = expandedStory === story.id;

        return (
          <div
            key={story.id}
            className="rounded-xl border border-gray-700 bg-gray-800 overflow-hidden"
          >
            <button
              onClick={() => setExpandedStory(isExpanded ? null : story.id)}
              className="flex w-full items-center justify-between p-4 text-left hover:bg-gray-750"
            >
              <div className="flex items-center gap-3">
                <StatusIcon
                  className={clsx('h-5 w-5', storyStatusColors[story.status])}
                />
                <div>
                  <div className="font-medium">{story.title}</div>
                  <div className="text-sm text-gray-400">
                    {story.storyPoints} points • {story.priority} priority
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    'rounded-full px-2 py-1 text-xs font-medium',
                    story.status === 'done'
                      ? 'bg-green-500/20 text-green-400'
                      : story.status === 'in_progress'
                      ? 'bg-yellow-500/20 text-yellow-400'
                      : 'bg-gray-700 text-gray-300'
                  )}
                >
                  {story.status.replace('_', ' ')}
                </span>
                {isExpanded ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="border-t border-gray-700 p-4">
                <p className="text-gray-300">{story.description}</p>

                {story.acceptanceCriteria.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-400">
                      Acceptance Criteria
                    </h4>
                    <ul className="mt-2 space-y-1">
                      {story.acceptanceCriteria.map((criterion, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-500"
                          />
                          {criterion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {story.filesCreated.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-400">
                      Files Created
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {story.filesCreated.map((file) => (
                        <span
                          key={file}
                          className="rounded bg-gray-700 px-2 py-1 font-mono text-xs"
                        >
                          {file}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {story.implementationNotes && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-400">
                      Implementation Notes
                    </h4>
                    <p className="mt-2 text-sm text-gray-300">
                      {story.implementationNotes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function LogsTab({ logs }: { logs: AgentLog[] }) {
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const roleColors: Record<string, string> = {
    idea_generator: 'bg-purple-500',
    architect: 'bg-blue-500',
    product_owner: 'bg-cyan-500',
    developer: 'bg-yellow-500',
    qa_engineer: 'bg-orange-500',
    tech_lead: 'bg-pink-500',
  };

  if (logs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-600 p-12 text-center">
        <Terminal className="mx-auto h-12 w-12 text-gray-500" />
        <h3 className="mt-4 text-lg font-medium">No agent logs yet</h3>
        <p className="mt-2 text-gray-400">
          Agent activity will appear here as the project progresses.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {logs.map((log) => (
        <div
          key={log.id}
          className="rounded-lg border border-gray-700 bg-gray-800"
        >
          <button
            onClick={() =>
              setExpandedLog(expandedLog === log.id ? null : log.id)
            }
            className="flex w-full items-center justify-between p-3 text-left hover:bg-gray-750"
          >
            <div className="flex items-center gap-3">
              <span
                className={clsx(
                  'rounded px-2 py-0.5 text-xs font-medium',
                  roleColors[log.agentRole] || 'bg-gray-600'
                )}
              >
                {log.agentRole.replace('_', ' ')}
              </span>
              <span className="text-sm">{log.action}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span>{log.tokensUsed} tokens</span>
              <span>{(log.duration / 1000).toFixed(1)}s</span>
              <span>
                {formatDistanceToNow(new Date(log.createdAt), {
                  addSuffix: true,
                })}
              </span>
              {expandedLog === log.id ? (
                <ChevronDown size={16} />
              ) : (
                <ChevronRight size={16} />
              )}
            </div>
          </button>

          {expandedLog === log.id && (
            <div className="border-t border-gray-700 p-3">
              <div className="mb-2 text-xs font-medium text-gray-400">
                Output:
              </div>
              <pre className="max-h-96 overflow-auto rounded bg-gray-900 p-3 text-xs">
                {log.output}
              </pre>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function FeedbackTab({
  projectId,
  currentSprint,
  feedback,
  isAwaitingFeedback,
}: {
  projectId: string;
  currentSprint?: Sprint;
  feedback: any[];
  isAwaitingFeedback: boolean;
}) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(4);
  const [feedbackText, setFeedbackText] = useState('');
  const [improvements, setImprovements] = useState('');
  const [features, setFeatures] = useState('');
  const [bugs, setBugs] = useState('');

  const submitMutation = useMutation({
    mutationFn: () =>
      feedbackApi.submit(currentSprint!.id, {
        overallRating: rating,
        feedback: feedbackText,
        improvementSuggestions: improvements
          .split('\n')
          .filter((s) => s.trim()),
        newFeatureRequests: features.split('\n').filter((s) => s.trim()),
        bugsFound: bugs.split('\n').filter((s) => s.trim()),
      }),
    onSuccess: () => {
      toast.success('Feedback submitted! Starting next sprint...');
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['feedback', projectId] });
      setFeedbackText('');
      setImprovements('');
      setFeatures('');
      setBugs('');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to submit feedback');
    },
  });

  return (
    <div className="space-y-6">
      {/* Submit Feedback Form */}
      {isAwaitingFeedback && currentSprint && (
        <div className="rounded-xl border-2 border-primary-500/50 bg-primary-500/10 p-6">
          <h3 className="text-xl font-semibold text-primary-400">
            Sprint {currentSprint.sprintNumber} Complete - Your Feedback Needed!
          </h3>
          <p className="mt-2 text-gray-300">
            Review the completed sprint and provide feedback to guide the next iteration.
          </p>

          <div className="mt-6 space-y-4">
            {/* Rating */}
            <div>
              <label className="block text-sm font-medium">
                Overall Rating
              </label>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    onClick={() => setRating(value)}
                    className="p-1"
                  >
                    <Star
                      size={32}
                      className={clsx(
                        'transition-colors',
                        value <= rating
                          ? 'fill-yellow-500 text-yellow-500'
                          : 'text-gray-600'
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback Text */}
            <div>
              <label className="block text-sm font-medium">
                General Feedback
              </label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-gray-600 bg-gray-800 p-3 focus:border-primary-500 focus:outline-none"
                placeholder="What did you think of this sprint's output?"
              />
            </div>

            {/* Improvements */}
            <div>
              <label className="block text-sm font-medium">
                Improvement Suggestions (one per line)
              </label>
              <textarea
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-gray-600 bg-gray-800 p-3 focus:border-primary-500 focus:outline-none"
                placeholder="What could be improved?"
              />
            </div>

            {/* New Features */}
            <div>
              <label className="block text-sm font-medium">
                New Feature Requests (one per line)
              </label>
              <textarea
                value={features}
                onChange={(e) => setFeatures(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-gray-600 bg-gray-800 p-3 focus:border-primary-500 focus:outline-none"
                placeholder="What new features would you like?"
              />
            </div>

            {/* Bugs */}
            <div>
              <label className="block text-sm font-medium">
                Bugs Found (one per line)
              </label>
              <textarea
                value={bugs}
                onChange={(e) => setBugs(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-gray-600 bg-gray-800 p-3 focus:border-primary-500 focus:outline-none"
                placeholder="Any bugs or issues?"
              />
            </div>

            <button
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending || !feedbackText.trim()}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-medium hover:bg-primary-700 disabled:opacity-50"
            >
              <Send size={20} />
              Submit Feedback & Start Next Sprint
            </button>
          </div>
        </div>
      )}

      {/* Previous Feedback */}
      <div>
        <h3 className="text-lg font-semibold">Feedback History</h3>
        {feedback.length === 0 ? (
          <p className="mt-4 text-gray-400">No feedback submitted yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {feedback.map((fb) => (
              <div
                key={fb.id}
                className="rounded-lg border border-gray-700 bg-gray-800 p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={16}
                        className={clsx(
                          i < fb.overallRating
                            ? 'fill-yellow-500 text-yellow-500'
                            : 'text-gray-600'
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-400">
                    {format(new Date(fb.createdAt), 'PPP')}
                  </span>
                </div>
                <p className="mt-2">{fb.feedback}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
