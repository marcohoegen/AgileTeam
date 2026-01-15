// WebSocket hook for real-time updates
import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();
  const { setWsConnected, addNotification, updateProject } = useStore();

  useEffect(() => {
    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setWsConnected(true);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setWsConnected(false);
        // Reconnect after 3 seconds
        setTimeout(connect, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setWsConnected(false);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleMessage(message);
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };
    };

    const handleMessage = (message: { type: string; data: any }) => {
      switch (message.type) {
        case 'connected':
          console.log('WebSocket connection confirmed');
          break;

        case 'project_created':
          toast.success(`New project created: ${message.data.name}`);
          queryClient.invalidateQueries({ queryKey: ['projects'] });
          queryClient.invalidateQueries({ queryKey: ['stats'] });
          break;

        case 'project_started':
          toast.success('Project started');
          queryClient.invalidateQueries({ queryKey: ['projects'] });
          break;

        case 'project_stopped':
          toast('Project stopped', { icon: '⏸️' });
          queryClient.invalidateQueries({ queryKey: ['projects'] });
          break;

        case 'phase_complete':
          toast.success(`Phase complete: ${message.data.phase}`);
          queryClient.invalidateQueries({
            queryKey: ['project', message.data.projectId],
          });
          break;

        case 'story_started':
          queryClient.invalidateQueries({
            queryKey: ['stories', message.data.story?.sprintId],
          });
          break;

        case 'story_complete':
          toast.success(`Story complete: ${message.data.story?.title}`);
          queryClient.invalidateQueries({
            queryKey: ['stories', message.data.story?.sprintId],
          });
          queryClient.invalidateQueries({ queryKey: ['stats'] });
          break;

        case 'sprint_complete':
          toast.success(
            `Sprint ${message.data.sprint?.sprintNumber} complete! Ready for review.`,
            { duration: 5000 }
          );
          queryClient.invalidateQueries({ queryKey: ['projects'] });
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
          break;

        default:
          console.log('Unknown WebSocket message:', message);
      }
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [setWsConnected, addNotification, updateProject, queryClient]);

  return wsRef.current;
}
