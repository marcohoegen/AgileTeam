import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  dashboardApi,
  projectsApi,
  notificationsApi,
  healthApi,
  type Project,
} from '../lib/api';
import {
  FolderKanban,
  Zap,
  CheckCircle2,
  ListChecks,
  Plus,
  Play,
  Pause,
  AlertCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

export default function Dashboard() {
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: dashboardApi.getStats,
    refetchInterval: 10000,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
    refetchInterval: 5000,
  });

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: healthApi.check,
    refetchInterval: 10000,
  });

  const createProjectMutation = useMutation({
    mutationFn: () => projectsApi.create(),
    onSuccess: () => {
      toast.success('Creating new project...');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create project');
    },
  });

  const startProjectMutation = useMutation({
    mutationFn: projectsApi.start,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const stopProjectMutation = useMutation({
    mutationFn: projectsApi.stop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const statCards = [
    {
      label: 'Total Projects',
      value: stats?.totalProjects || 0,
      icon: FolderKanban,
      color: 'bg-blue-500',
    },
    {
      label: 'Active Projects',
      value: stats?.activeProjects || 0,
      icon: Zap,
      color: 'bg-green-500',
    },
    {
      label: 'Completed Sprints',
      value: stats?.completedSprints || 0,
      icon: CheckCircle2,
      color: 'bg-purple-500',
    },
    {
      label: 'Stories Completed',
      value: stats?.storiesCompleted || 0,
      icon: ListChecks,
      color: 'bg-orange-500',
    },
  ];

  const awaitingFeedback = projects.filter(
    (p) => p.status === 'awaiting_feedback'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-400">
            AI-powered autonomous development team
          </p>
        </div>
        <button
          onClick={() => createProjectMutation.mutate()}
          disabled={createProjectMutation.isPending}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium transition-colors hover:bg-primary-700 disabled:opacity-50"
        >
          <Plus size={20} />
          New Project
        </button>
      </div>

      {/* Ollama Status */}
      {health && health.ollama !== 'connected' && (
        <div className="flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
          <AlertCircle className="h-5 w-5 text-yellow-500" />
          <div>
            <div className="font-medium text-yellow-500">Ollama Not Connected</div>
            <div className="text-sm text-gray-400">
              Make sure Ollama is running locally. Run `ollama serve` to start it.
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-700 bg-gray-800 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">{stat.label}</p>
                <p className="mt-1 text-3xl font-bold">{stat.value}</p>
              </div>
              <div className={clsx('rounded-lg p-3', stat.color)}>
                <stat.icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Awaiting Feedback Section */}
      {awaitingFeedback.length > 0 && (
        <div className="rounded-xl border border-primary-500/30 bg-primary-500/10 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-primary-400">
            <AlertCircle size={24} />
            Awaiting Your Feedback ({awaitingFeedback.length})
          </h2>
          <div className="space-y-3">
            {awaitingFeedback.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg bg-gray-800 p-4 transition-colors hover:bg-gray-750"
              >
                <div>
                  <div className="font-medium">{project.name}</div>
                  <div className="text-sm text-gray-400">
                    {project.description}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-primary-600 px-3 py-1 text-sm">
                    Review Sprint
                  </span>
                  <ArrowRight size={20} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Active Projects */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">Projects</h2>
        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-600 p-12 text-center">
            <FolderKanban className="mx-auto h-12 w-12 text-gray-500" />
            <h3 className="mt-4 text-lg font-medium">No projects yet</h3>
            <p className="mt-2 text-gray-400">
              Create your first AI-driven project to get started
            </p>
            <button
              onClick={() => createProjectMutation.mutate()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium hover:bg-primary-700"
            >
              <Plus size={20} />
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onStart={() => startProjectMutation.mutate(project.id)}
                onStop={() => stopProjectMutation.mutate(project.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProjectCard({
  project,
  onStart,
  onStop,
}: {
  project: Project;
  onStart: () => void;
  onStop: () => void;
}) {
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
    <div className="card-hover rounded-xl border border-gray-700 bg-gray-800 p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <Link
            to={`/projects/${project.id}`}
            className="text-lg font-semibold hover:text-primary-400"
          >
            {project.name}
          </Link>
          <p className="mt-1 line-clamp-2 text-sm text-gray-400">
            {project.description}
          </p>
        </div>
        <span
          className={clsx(
            'ml-2 rounded-full px-2 py-1 text-xs font-medium',
            statusColors[project.status] || 'bg-gray-500'
          )}
        >
          {project.status.replace('_', ' ')}
        </span>
      </div>

      {/* Tech Stack */}
      <div className="mt-4 flex flex-wrap gap-1">
        {project.techStack.languages.slice(0, 3).map((lang) => (
          <span
            key={lang}
            className="rounded bg-gray-700 px-2 py-0.5 text-xs text-gray-300"
          >
            {lang}
          </span>
        ))}
        {project.techStack.frameworks.slice(0, 2).map((fw) => (
          <span
            key={fw}
            className="rounded bg-gray-700 px-2 py-0.5 text-xs text-gray-300"
          >
            {fw}
          </span>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-gray-700 pt-4">
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Clock size={14} />
          {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
        </div>

        <div className="flex gap-2">
          {project.isRunning ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                onStop();
              }}
              className="flex items-center gap-1 rounded-lg bg-gray-700 px-3 py-1.5 text-sm hover:bg-gray-600"
            >
              <Pause size={14} />
              Stop
            </button>
          ) : project.status !== 'awaiting_feedback' && project.status !== 'completed' ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                onStart();
              }}
              className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-sm hover:bg-green-700"
            >
              <Play size={14} />
              Start
            </button>
          ) : null}
          <Link
            to={`/projects/${project.id}`}
            className="rounded-lg bg-primary-600 px-3 py-1.5 text-sm hover:bg-primary-700"
          >
            View
          </Link>
        </div>
      </div>

      {/* Running indicator */}
      {project.isRunning && (
        <div className="mt-3 flex items-center gap-2 text-sm text-green-400">
          <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
          Running...
        </div>
      )}
    </div>
  );
}
