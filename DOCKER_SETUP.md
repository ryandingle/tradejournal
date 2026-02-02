# Docker Setup Guide for WSL/Ubuntu

## Fixing Docker Permission Issues

If you get a "permission denied" error when accessing Docker, you have several options:

### Option 1: Add User to Docker Group (Recommended)

This is the best long-term solution:

```bash
# Add your user to the docker group
sudo usermod -aG docker $USER

# Apply the changes (choose one):
# Option A: Log out and log back in
# Option B: Run this command to apply immediately:
newgrp docker

# Verify it works:
docker info
```

### Option 2: Fix Socket Permissions (Temporary)

This is a quick fix but may need to be repeated:

```bash
sudo chmod 666 /var/run/docker.sock
```

**Note:** This is less secure and the permissions may reset after Docker Desktop restarts.

### Option 3: Use Sudo (Not Recommended)

You can use `sudo` with docker commands, but this is not ideal for scripts:

```bash
sudo docker compose -f docker-compose.dev.yml up -d
```

## Quick Setup Commands

After fixing permissions, you can run:

```bash
# Option 1: Use the setup script
npm run docker:setup

# Option 2: Manual setup
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d postgres
sleep 10
docker compose -f docker-compose.dev.yml run --rm app npx prisma generate
docker compose -f docker-compose.dev.yml run --rm app npx prisma db push
docker compose -f docker-compose.dev.yml up -d app
```

## Verify Docker is Working

```bash
# Check Docker version
docker --version

# Check Docker info (should work without sudo after Option 1)
docker info

# Check Docker Compose
docker compose version
```

## Troubleshooting

### Docker Desktop Not Running (WSL)

If you're using WSL, make sure Docker Desktop is running on Windows. The Docker daemon runs on Windows and WSL connects to it.

### Still Getting Permission Errors

1. Make sure Docker Desktop is running
2. Restart WSL: `wsl --shutdown` (from Windows PowerShell)
3. Verify your user is in the docker group: `groups | grep docker`
4. Try logging out and back in

