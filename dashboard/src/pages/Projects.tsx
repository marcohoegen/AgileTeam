import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, type Project } from '../lib/api';
import { Link } from 'react-router-dom';
import {
  Plus,
  Play,
  Pause,
  Trash2,
  Clock,
  Search,
  Filter,
  FolderKanban,
} from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

const statusFilters = [
  { value: 'all', label: 'All' },
  { value: 'running', label: 'Running' },
  { value: 'awaiting_feedback', label: 'Awaiting Feedback' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export default function Projects() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
    refetchInterval: 5000,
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
      toast.success('Project started');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const stopProjectMutation = useMutation({
    mutationFn: projectsApi.stop,
    onSuccess: () => {
      toast.success('Project stopped');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: projectsApi.delete,
    onSuccess: () => {
      toast.success('Project deleted');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(search.toLowerCase()) ||
      project.description.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'running' && project.isRunning) ||
      project.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="text-gray-400">
            Manage your AI-developed software projects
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

      {/* Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-700 bg-gray-800 py-2 pl-10 pr-4 focus:border-primary-500 focus:outline-none md:w-80"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={20} className="text-gray-400" />
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              className={clsx(
                'rounded-lg px-3 py-1.5 text-sm transition-colors',
                statusFilter === filter.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Projects List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-600 p-12 text-center">
          <FolderKanban className="mx-auto h-12 w-12 text-gray-500" />
          <h3 className="mt-4 text-lg font-medium">No projects found</h3>
          <p className="mt-2 text-gray-400">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first AI-driven project to get started'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-700">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">
                  Tech Stack
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-400">
                  Updated
                </th>
                <th className="px-6 py-3 text-right text-sm font-medium text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredProjects.map((project) => (
                <tr
                  key={project.id}
                  className="bg-gray-800/50 hover:bg-gray-800"
                >
                  <td className="px-6 py-4">
                    <Link
                      to={`/projects/${project.id}`}
                      className="font-medium hover:text-primary-400"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-1 line-clamp-1 text-sm text-gray-400">
                      {project.description}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded bg-gray-700 px-2 py-1 text-sm">
                      {project.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {project.isRunning && (
                        <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                      )}
                      <span
                        className={clsx(
                          'rounded-full px-2 py-1 text-xs font-medium',
                          statusColors[project.status] || 'bg-gray-500'
                        )}
                      >
                        {project.status.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {project.techStack.languages.slice(0, 2).map((lang) => (
                        <span
                          key={lang}
                          className="rounded bg-gray-700 px-2 py-0.5 text-xs"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      {formatDistanceToNow(new Date(project.updatedAt), {
                        addSuffix: true,
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {project.isRunning ? (
                        <button
                          onClick={() => stopProjectMutation.mutate(project.id)}
                          className="rounded-lg bg-gray-700 p-2 hover:bg-gray-600"
                          title="Stop"
                        >
                          <Pause size={16} />
                        </button>
                      ) : project.status !== 'awaiting_feedback' &&
                        project.status !== 'completed' ? (
                        <button
                          onClick={() => startProjectMutation.mutate(project.id)}
                          className="rounded-lg bg-green-600 p-2 hover:bg-green-700"
                          title="Start"
                        >
                          <Play size={16} />
                        </button>
                      ) : null}
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              'Are you sure you want to delete this project?'
                            )
                          ) {
                            deleteProjectMutation.mutate(project.id);
                          }
                        }}
                        className="rounded-lg bg-red-600/20 p-2 text-red-500 hover:bg-red-600/30"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
