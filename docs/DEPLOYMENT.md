# Deployment Guide

This guide covers deploying AgileTeam for production use.

## Overview

AgileTeam is designed to run locally on your development machine or home server. It requires:
- A machine with sufficient RAM for Ollama (8GB minimum, 32GB+ recommended)
- Node.js runtime for the backend and dashboard
- Persistent storage for the SQLite database

## System Requirements

### Minimum Requirements
- **CPU**: 4+ cores
- **RAM**: 8GB (for 7B models)
- **Storage**: 20GB free space
- **OS**: Linux, macOS, or Windows with WSL2

### Recommended Requirements
- **CPU**: 8+ cores (faster LLM inference)
- **RAM**: 32GB+ (for 34B models)
- **GPU**: NVIDIA GPU with CUDA (optional, significantly faster)
- **Storage**: 100GB+ (for multiple models and projects)

## Production Deployment

### 1. Prepare the Environment

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node --version  # Should be 20+
npm --version   # Should be 9+
```

### 2. Install Ollama

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Enable as service
sudo systemctl enable ollama
sudo systemctl start ollama

# Pull models
ollama pull codellama:34b
```

### 3. Deploy AgileTeam

```bash
# Clone or copy to production location
cd /opt
sudo mkdir agileteam
sudo chown $USER:$USER agileteam
cd agileteam

# Copy files (or git clone)
cp -r /home/marco/repos/AgileTeam/* .

# Install production dependencies
npm ci --production

# Build the dashboard
npm run build

# Initialize database
npm run db:init
```

### 4. Create Systemd Service

Create `/etc/systemd/system/agileteam.service`:

```ini
[Unit]
Description=AgileTeam AI Development System
After=network.target ollama.service

[Service]
Type=simple
User=marco
WorkingDirectory=/opt/agileteam
Environment=NODE_ENV=production
Environment=PORT=3001
ExecStart=/usr/bin/node backend/dist/index.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable agileteam
sudo systemctl start agileteam
```

### 5. Serve the Dashboard

For production, serve the built dashboard with nginx:

```bash
sudo apt install nginx
```

Create `/etc/nginx/sites-available/agileteam`:

```nginx
server {
    listen 80;
    server_name localhost;

    # Dashboard static files
    root /opt/agileteam/dashboard/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket proxy
    location /ws {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

Enable and start:

```bash
sudo ln -s /etc/nginx/sites-available/agileteam /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Docker Deployment (Alternative)

### Dockerfile

```dockerfile
FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY dashboard/package*.json ./dashboard/
COPY shared/package*.json ./shared/

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Create data directory
RUN mkdir -p backend/data projects

EXPOSE 3001

CMD ["node", "backend/dist/index.js"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  agileteam:
    build: .
    ports:
      - "3001:3001"
    volumes:
      - ./backend/data:/app/backend/data
      - ./projects:/app/projects
    environment:
      - NODE_ENV=production
      - OLLAMA_HOST=host.docker.internal:11434
    extra_hosts:
      - "host.docker.internal:host-gateway"
    restart: unless-stopped

  # Optional: nginx for serving dashboard
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./dashboard/dist:/usr/share/nginx/html:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - agileteam
    restart: unless-stopped
```

Run with:

```bash
docker-compose up -d
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend server port |
| `NODE_ENV` | `development` | Environment mode |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama server URL |

## Backup and Recovery

### Database Backup

```bash
# Create backup
cp /opt/agileteam/backend/data/agile_team.db /backup/agile_team_$(date +%Y%m%d).db

# Automate with cron
# Add to crontab: 0 2 * * * cp /opt/agileteam/backend/data/agile_team.db /backup/agile_team_$(date +\%Y\%m\%d).db
```

### Project Backup

```bash
# Backup all generated projects
tar -czf /backup/projects_$(date +%Y%m%d).tar.gz /opt/agileteam/projects/
```

### Recovery

```bash
# Restore database
cp /backup/agile_team_20260114.db /opt/agileteam/backend/data/agile_team.db

# Restore projects
tar -xzf /backup/projects_20260114.tar.gz -C /
```

## Monitoring

### Check Service Status

```bash
# AgileTeam backend
sudo systemctl status agileteam

# Ollama
sudo systemctl status ollama

# View logs
sudo journalctl -u agileteam -f
sudo journalctl -u ollama -f
```

### Health Check

```bash
# API health
curl http://localhost:3001/api/health

# Expected response:
# {"success":true,"data":{"status":"healthy","ollama":"connected","activeProjects":0}}
```

### Resource Monitoring

```bash
# Watch system resources during LLM inference
htop

# GPU monitoring (if using NVIDIA)
watch -n 1 nvidia-smi
```

## GPU Acceleration

For faster inference with NVIDIA GPUs:

```bash
# Install NVIDIA drivers (if not installed)
sudo apt install nvidia-driver-535

# Ollama automatically uses GPU if available
# Verify with:
ollama run codellama:7b "test" --verbose
# Should show "using GPU" or similar
```

## Security Considerations

1. **Network Access**: By default, bind only to localhost. Use a reverse proxy for external access.

2. **No Authentication**: AgileTeam doesn't include authentication. Add nginx basic auth or a VPN if needed:
   ```nginx
   auth_basic "AgileTeam";
   auth_basic_user_file /etc/nginx/.htpasswd;
   ```

3. **File Permissions**: Ensure proper ownership:
   ```bash
   chown -R marco:marco /opt/agileteam
   chmod -R 750 /opt/agileteam
   ```

4. **Secrets**: No API keys are stored, but be cautious with generated code that might contain sensitive data.

## Updating

```bash
# Stop the service
sudo systemctl stop agileteam

# Backup database
cp backend/data/agile_team.db /backup/

# Pull updates
git pull origin main

# Install dependencies
npm ci

# Rebuild
npm run build

# Run migrations if any
npm run db:init

# Restart
sudo systemctl start agileteam
```

## Troubleshooting Production Issues

### Service Won't Start

```bash
# Check logs
sudo journalctl -u agileteam -n 50

# Check permissions
ls -la /opt/agileteam/backend/data/

# Manual test
cd /opt/agileteam && node backend/dist/index.js
```

### Ollama Connection Failed

```bash
# Check Ollama status
sudo systemctl status ollama

# Test directly
curl http://localhost:11434/api/tags

# Restart Ollama
sudo systemctl restart ollama
```

### High Memory Usage

```bash
# Check memory
free -h

# Use smaller model
ollama rm codellama:34b
ollama pull codellama:7b
# Update config in Settings page
```

### Database Corruption

```bash
# Check database integrity
sqlite3 backend/data/agile_team.db "PRAGMA integrity_check;"

# If corrupted, restore from backup
cp /backup/agile_team_latest.db backend/data/agile_team.db
```
