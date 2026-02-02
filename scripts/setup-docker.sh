#!/bin/bash

# Setup script for Docker Compose development environment

set -e

echo "🚀 Setting up Trade Journal with Docker Compose..."

# Check if Docker is running
echo "🔍 Checking Docker status..."
if docker info > /dev/null 2>&1; then
    echo "✅ Docker is running"
else
    echo "⚠️  Docker permission issue detected."
    echo ""
    echo "To fix this, run one of the following:"
    echo ""
    echo "Option 1: Add your user to the docker group (recommended):"
    echo "  sudo usermod -aG docker $USER"
    echo "  # Then log out and log back in, or run: newgrp docker"
    echo ""
    echo "Option 2: Use sudo (not recommended for scripts):"
    echo "  sudo docker compose -f docker-compose.dev.yml up -d"
    echo ""
    echo "Option 3: Fix socket permissions (temporary):"
    echo "  sudo chmod 666 /var/run/docker.sock"
    echo ""
    read -p "Do you want to try with sudo? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        DOCKER_CMD="sudo docker compose"
        echo "⚠️  Using sudo for Docker commands..."
    else
        echo "❌ Please fix Docker permissions and try again."
        exit 1
    fi
fi

# Set default docker command if not set (use 'docker compose' for v2, fallback to 'docker-compose' for v1)
if command -v docker &> /dev/null && docker compose version &> /dev/null; then
    DOCKER_CMD=${DOCKER_CMD:-"docker compose"}
else
    DOCKER_CMD=${DOCKER_CMD:-"docker-compose"}
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file. Please update DATABASE_URL if needed."
fi

# Start PostgreSQL first
echo "🐘 Starting PostgreSQL..."
$DOCKER_CMD -f docker-compose.dev.yml up -d postgres

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Check if PostgreSQL is ready
until $DOCKER_CMD -f docker-compose.dev.yml exec -T postgres pg_isready -U tradejournal > /dev/null 2>&1; do
    echo "⏳ Still waiting for PostgreSQL..."
    sleep 2
done

echo "✅ PostgreSQL is ready!"

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
$DOCKER_CMD -f docker-compose.dev.yml run --rm app npx prisma generate

# Push database schema
echo "📊 Setting up database schema..."
$DOCKER_CMD -f docker-compose.dev.yml run --rm app npx prisma db push

echo "✅ Database setup complete!"

# Start the application
echo "🚀 Starting application..."
$DOCKER_CMD -f docker-compose.dev.yml up -d app

echo ""
echo "✅ Setup complete!"
echo ""
echo "📊 Access the application at: http://localhost:3000"
echo "🗄️  Access Prisma Studio with: npm run docker:studio"
echo ""
echo "📝 Useful commands:"
echo "   - View logs: npm run docker:logs"
echo "   - Stop services: npm run docker:down"
echo "   - Restart services: npm run docker:dev"

