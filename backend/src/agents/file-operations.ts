// File Operations - Handles file system operations for agent-generated code
import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

class FileOperations {
  async createDirectory(dirPath: string): Promise<void> {
    await fs.mkdir(dirPath, { recursive: true });
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    const dir = path.dirname(filePath);
    await this.createDirectory(dir);
    await fs.writeFile(filePath, content, 'utf-8');
  }

  async readFile(filePath: string): Promise<string> {
    return await fs.readFile(filePath, 'utf-8');
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    await fs.unlink(filePath);
  }

  async deleteDirectory(dirPath: string): Promise<void> {
    await fs.rm(dirPath, { recursive: true, force: true });
  }

  async listFiles(dirPath: string, pattern?: string): Promise<string[]> {
    const files: string[] = [];
    
    async function walk(currentPath: string, relativePath: string = ''): Promise<void> {
      try {
        const entries = await fs.readdir(currentPath, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(currentPath, entry.name);
          const relPath = path.join(relativePath, entry.name);
          
          // Skip node_modules and .git
          if (entry.name === 'node_modules' || entry.name === '.git') {
            continue;
          }
          
          if (entry.isDirectory()) {
            await walk(fullPath, relPath);
          } else {
            if (!pattern || relPath.match(new RegExp(pattern))) {
              files.push(relPath);
            }
          }
        }
      } catch (e) {
        // Directory might not exist yet
      }
    }
    
    await walk(dirPath);
    return files;
  }

  async copyFile(src: string, dest: string): Promise<void> {
    const dir = path.dirname(dest);
    await this.createDirectory(dir);
    await fs.copyFile(src, dest);
  }

  async moveFile(src: string, dest: string): Promise<void> {
    await this.copyFile(src, dest);
    await this.deleteFile(src);
  }

  async initGitRepo(dirPath: string): Promise<void> {
    try {
      await execAsync('git init', { cwd: dirPath });
      await this.writeFile(
        path.join(dirPath, '.gitignore'),
        `node_modules/
dist/
build/
.env
.env.local
*.log
.DS_Store
coverage/
.pytest_cache/
__pycache__/
*.pyc
.venv/
venv/
`
      );
      await execAsync('git add .gitignore', { cwd: dirPath });
      await execAsync('git commit -m "Initial commit"', { cwd: dirPath });
    } catch (e) {
      console.error('Failed to init git repo:', e);
    }
  }

  async gitCommit(dirPath: string, message: string): Promise<void> {
    try {
      await execAsync('git add -A', { cwd: dirPath });
      // Check if there are changes to commit
      const { stdout } = await execAsync('git status --porcelain', { cwd: dirPath });
      if (stdout.trim()) {
        await execAsync(`git commit -m "${message.replace(/"/g, '\\"')}"`, { cwd: dirPath });
      }
    } catch (e) {
      console.error('Failed to commit:', e);
    }
  }

  async runCommand(command: string, cwd: string): Promise<{ stdout: string; stderr: string }> {
    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd,
        timeout: 120000, // 2 minute timeout
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      });
      return { stdout, stderr };
    } catch (error: any) {
      return { stdout: error.stdout || '', stderr: error.stderr || error.message };
    }
  }

  async getFileTree(dirPath: string): Promise<any> {
    const tree: any = {};
    
    async function buildTree(currentPath: string, node: any): Promise<void> {
      try {
        const entries = await fs.readdir(currentPath, { withFileTypes: true });
        
        for (const entry of entries) {
          if (entry.name === 'node_modules' || entry.name === '.git') {
            continue;
          }
          
          if (entry.isDirectory()) {
            node[entry.name + '/'] = {};
            await buildTree(path.join(currentPath, entry.name), node[entry.name + '/']);
          } else {
            node[entry.name] = 'file';
          }
        }
      } catch (e) {
        // Directory might not exist
      }
    }
    
    await buildTree(dirPath, tree);
    return tree;
  }
}

export const fileOperations = new FileOperations();
