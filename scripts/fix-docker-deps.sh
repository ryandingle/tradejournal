#!/bin/bash

# Script to fix Docker dependencies issue

set -e

echo "🔧 Fixing Docker dependencies..."

# Determine which docker compose command to use
DOCKER_COMPOSE_CMD=""
if command -v docker &> /dev/null && docker compose version &> /dev/null; then
    DOCKER_COMPOSE_CMD="docker compose"
elif command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE_CMD="docker-compose"
else
    echo "❌ Docker Compose is not installed."
    exit 1
fi

echo "📦 Stopping containers..."
$DOCKER_COMPOSE_CMD -f docker-compose.dev.yml down

echo "🔨 Rebuilding containers with no cache..."
$DOCKER_COMPOSE_CMD -f docker-compose.dev.yml build --no-cache app

echo "🚀 Starting containers..."
$DOCKER_COMPOSE_CMD -f docker-compose.dev.yml up -d

echo "⏳ Waiting for app to be ready..."
sleep 5

echo "✅ Done! Check logs with: npm run docker:logs"

