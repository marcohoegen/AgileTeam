import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { healthApi } from '../lib/api';
import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Server,
  Database,
  Cpu,
  RefreshCw,
  Check,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function Settings() {
  const queryClient = useQueryClient();
  const [ollamaModel, setOllamaModel] = useState('codellama:34b');
  const [availableModels, setAvailableModels] = useState<string[]>([]);

  const { data: health, refetch: refetchHealth } = useQuery({
    queryKey: ['health'],
    queryFn: healthApi.check,
    refetchInterval: 10000,
  });

  // Fetch available Ollama models
  useEffect(() => {
    fetch('http://localhost:11434/api/tags')
      .then((res) => res.json())
      .then((data) => {
        if (data.models) {
          setAvailableModels(data.models.map((m: any) => m.name));
        }
      })
      .catch(() => {
        // Ollama not available
      });
  }, []);

  const saveSettings = () => {
    // Save to backend config
    fetch('/api/config/ollama_model', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: ollamaModel }),
    })
      .then(() => {
        toast.success('Settings saved');
        refetchHealth();
      })
      .catch(() => {
        toast.error('Failed to save settings');
      });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-gray-400">Configure your AgileTeam system</p>
      </div>

      {/* System Status */}
      <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Server size={24} />
            System Status
          </h2>
          <button
            onClick={() => refetchHealth()}
            className="flex items-center gap-2 rounded-lg bg-gray-700 px-3 py-1.5 text-sm hover:bg-gray-600"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {/* Backend Status */}
          <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
            <div className="flex items-center gap-2">
              <Database size={20} className="text-gray-400" />
              <span className="text-sm text-gray-400">Backend API</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div
                className={clsx(
                  'h-3 w-3 rounded-full',
                  health ? 'bg-green-500' : 'bg-red-500'
                )}
              />
              <span className="font-medium">
                {health ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          {/* Ollama Status */}
          <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
            <div className="flex items-center gap-2">
              <Cpu size={20} className="text-gray-400" />
              <span className="text-sm text-gray-400">Ollama LLM</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div
                className={clsx(
                  'h-3 w-3 rounded-full',
                  health?.ollama === 'connected' ? 'bg-green-500' : 'bg-red-500'
                )}
              />
              <span className="font-medium">
                {health?.ollama === 'connected' ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          {/* Active Projects */}
          <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
            <div className="flex items-center gap-2">
              <SettingsIcon size={20} className="text-gray-400" />
              <span className="text-sm text-gray-400">Active Projects</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold">
                {health?.activeProjects || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Ollama Configuration */}
      <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Cpu size={24} />
          Ollama Configuration
        </h2>

        {health?.ollama !== 'connected' && (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            <div>
              <div className="font-medium text-yellow-500">
                Ollama Not Running
              </div>
              <div className="text-sm text-gray-400">
                Start Ollama with: <code className="rounded bg-gray-900 px-2 py-0.5">ollama serve</code>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium">Model</label>
            <select
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              className="mt-1 w-full max-w-md rounded-lg border border-gray-600 bg-gray-900 p-3 focus:border-primary-500 focus:outline-none"
            >
              {availableModels.length > 0 ? (
                availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))
              ) : (
                <>
                  <option value="codellama:34b">codellama:34b</option>
                  <option value="codellama:13b">codellama:13b</option>
                  <option value="codellama:7b">codellama:7b</option>
                  <option value="llama2:70b">llama2:70b</option>
                  <option value="llama2:13b">llama2:13b</option>
                  <option value="mistral:7b">mistral:7b</option>
                  <option value="mixtral:8x7b">mixtral:8x7b</option>
                  <option value="deepseek-coder:33b">deepseek-coder:33b</option>
                  <option value="phind-codellama:34b">phind-codellama:34b</option>
                </>
              )}
            </select>
            <p className="mt-1 text-sm text-gray-400">
              Recommended: codellama:34b or deepseek-coder:33b for best code quality
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={saveSettings}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-medium hover:bg-primary-700"
            >
              <Check size={20} />
              Save Settings
            </button>
          </div>
        </div>
      </div>

      {/* Quick Start Guide */}
      <div className="rounded-xl border border-gray-700 bg-gray-800 p-6">
        <h2 className="text-xl font-semibold">Quick Start Guide</h2>
        <div className="mt-4 space-y-4 text-gray-300">
          <div>
            <h3 className="font-medium">1. Install Ollama</h3>
            <code className="mt-1 block rounded bg-gray-900 p-2 text-sm">
              curl -fsSL https://ollama.com/install.sh | sh
            </code>
          </div>
          <div>
            <h3 className="font-medium">2. Pull a Code Model</h3>
            <code className="mt-1 block rounded bg-gray-900 p-2 text-sm">
              ollama pull codellama:34b
            </code>
          </div>
          <div>
            <h3 className="font-medium">3. Start Ollama Server</h3>
            <code className="mt-1 block rounded bg-gray-900 p-2 text-sm">
              ollama serve
            </code>
          </div>
          <div>
            <h3 className="font-medium">4. Create Your First Project</h3>
            <p className="text-sm text-gray-400">
              Go to the Dashboard and click "New Project". The AI will generate
              an innovative idea and start developing it autonomously!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
