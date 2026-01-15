// Ollama LLM Client
import { DEFAULT_CONFIG, OllamaConfig } from '../types';

export interface LLMResponse {
  content: string;
  tokensUsed: number;
  duration: number;
}

export class OllamaClient {
  private config: OllamaConfig;

  constructor(config?: Partial<OllamaConfig>) {
    this.config = { ...DEFAULT_CONFIG.ollama, ...config };
  }

  async generate(prompt: string, systemPrompt?: string): Promise<LLMResponse> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.config.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.config.model,
          prompt: prompt,
          system: systemPrompt,
          stream: false,
          options: {
            temperature: this.config.temperature,
            num_ctx: this.config.contextLength,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const duration = Date.now() - startTime;

      return {
        content: data.response,
        tokensUsed: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        duration,
      };
    } catch (error: any) {
      throw new Error(`Failed to communicate with Ollama: ${error.message}`);
    }
  }

  async chat(messages: { role: 'system' | 'user' | 'assistant'; content: string }[]): Promise<LLMResponse> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.config.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          stream: false,
          options: {
            temperature: this.config.temperature,
            num_ctx: this.config.contextLength,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const duration = Date.now() - startTime;

      return {
        content: data.message?.content || '',
        tokensUsed: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        duration,
      };
    } catch (error: any) {
      throw new Error(`Failed to communicate with Ollama: ${error.message}`);
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.config.baseUrl}/api/tags`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.models?.map((m: any) => m.name) || [];
    } catch {
      return [];
    }
  }

  setModel(model: string): void {
    this.config.model = model;
  }

  getConfig(): OllamaConfig {
    return { ...this.config };
  }
}

export const ollamaClient = new OllamaClient();
