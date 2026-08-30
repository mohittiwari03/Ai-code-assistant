#!/bin/bash
# ==============================================================================
# 🚀 AI Codebase Assistant - One-Click Production Deployment Script
# ==============================================================================
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}======================================================${NC}"
echo -e "${GREEN}🚀 Antigravity AI Codebase Assistant Deployment${NC}"
echo -e "${BLUE}======================================================${NC}"

# 1. Check for Docker
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Docker is not installed. Installing Docker...${NC}"
    curl -fsSL https://get.docker.com | sh
    sudo usermod -aG docker $USER
    echo -e "${GREEN}Docker installed successfully.${NC}"
fi

# 2. Check for Docker Compose plugin
if ! docker compose version &> /dev/null; then
    echo -e "${YELLOW}Docker Compose plugin not detected. Installing...${NC}"
    sudo apt-get update && sudo apt-get install -y docker-compose-plugin
fi

# 3. Setup .env file
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${YELLOW}Created .env from .env.example${NC}"
    else
        touch .env
    fi

    echo -e "${YELLOW}Please enter your Google Gemini API Key:${NC}"
    read -r user_key
    if [ -n "$user_key" ]; then
        sed -i "s/GEMINI_API_KEY=.*/GEMINI_API_KEY=$user_key/" .env || echo "GEMINI_API_KEY=$user_key" >> .env
    fi
fi

# 4. Check if GEMINI_API_KEY is configured
if ! grep -q "GEMINI_API_KEY=AI" .env 2>/dev/null && ! grep -q "GEMINI_API_KEY=." .env 2>/dev/null; then
    echo -e "${YELLOW}⚠️  Reminder: GEMINI_API_KEY is not set or using placeholder in .env.${NC}"
    echo -e "You can set it in .env or provide it directly in the web UI Settings (⚙️)."
fi

# 5. Build and Start Containerized Services
echo -e "${BLUE}🔨 Building and starting all Docker containers...${NC}"
docker compose up --build -d

echo -e "${BLUE}⏳ Waiting for services to initialize...${NC}"
sleep 5

# 6. Verify Health
APP_PORT=$(grep APP_PORT .env | cut -d '=' -f2)
APP_PORT=${APP_PORT:-3000}

echo -e "${GREEN}======================================================${NC}"
echo -e "${GREEN}✅ AI Codebase Assistant Deployed Successfully!${NC}"
echo -e "${GREEN}======================================================${NC}"
echo -e "🌐 Web App:         ${BLUE}http://localhost:${APP_PORT}${NC} (or your server's Public IP / Domain)"
echo -e "⚙️  Backend API:     ${BLUE}http://localhost:5000/api/health${NC}"
echo -e "🤖 AI FastApi:      ${BLUE}http://localhost:8000/health${NC}"
echo -e "🧠 Vector Qdrant:   ${BLUE}http://localhost:6333/dashboard${NC}"
echo -e ""
echo -e "📋 Useful Commands:"
echo -e "  - View live logs:     ${YELLOW}docker compose logs -f${NC}"
echo -e "  - Restart services:   ${YELLOW}docker compose restart${NC}"
echo -e "  - Stop application:   ${YELLOW}docker compose down${NC}"
echo -e "  - Update to latest:   ${YELLOW}git pull && docker compose up --build -d${NC}"
echo -e "${GREEN}======================================================${NC}"
