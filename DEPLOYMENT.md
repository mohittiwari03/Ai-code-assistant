# 🚀 Production Deployment Guide

This guide covers deploying the **Antigravity AI Codebase Assistant** using two recommended architectures:
1. **[Vercel + Render Deployment](#-part-1-deploying-on-vercel--render-cloud-saas)** *(Frontend on Vercel Edge + Backend & AI Microservice on Render Free/Starter Tier)*
2. **[Docker Compose on Cloud VPS](#-part-2-deploying-via-docker-compose-vps)** *(All-in-one containerized stack on AWS EC2, DigitalOcean, Hetzner, etc.)*

---

## ⚡ Part 1: Deploying on Vercel + Render (Cloud SaaS)

```mermaid
graph LR
    User([User Browser]) -->|HTTPS| Vercel[Vercel: React Frontend]
    Vercel -->|REST & SSE Stream| RenderBackend[Render: Node.js Gateway]
    RenderBackend -->|Internal RPC / HTTP| RenderAI[Render: Python FastAPI AI Engine]
    RenderAI -->|Embeddings & Reasoning| Gemini[Google Gemini API]
```

### Step 1: Deploy Backend & AI Service to Render (1-Click Blueprint)

1. Push your repository to **GitHub**.
2. Go to your **[Render Dashboard](https://dashboard.render.com/)**.
3. Click **"New +"** in the top navigation and select **"Blueprint"**.
4. Connect your GitHub repository `ai-code-assistant`.
5. Render will automatically detect the **[`render.yaml`](file:///c:/AI-ML/ai-code-assistant/render.yaml)** file in your repository and configure two services:
   - **`ai-code-ai-service`** (Python FastAPI Service)
   - **`ai-code-backend`** (Node.js Express Gateway)
6. Enter your `GEMINI_API_KEY` when prompted in the setup screen.
7. Click **"Apply"** to deploy both services simultaneously.
8. Once the build finishes, copy your **`ai-code-backend`** public URL (e.g., `https://ai-code-backend-xxxx.onrender.com`).

> [!TIP]
> **Manual Service Setup (Alternative to Blueprint)**:
> If you prefer creating services manually on Render:
> - **AI Service**: New Web Service -> Root Dir: `ai-service` -> Runtime: `Python 3` -> Build: `pip install -r requirements.txt` -> Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT` -> Set `GEMINI_API_KEY`.
> - **Backend Gateway**: New Web Service -> Root Dir: `backend` -> Runtime: `Node` -> Build: `npm install --include=dev && npm run build` -> Start: `npm start` -> Set `AI_SERVICE_URL` to your AI Service URL and `GEMINI_API_KEY`.

---

### Step 2: Deploy Frontend to Vercel

1. Log in to **[Vercel Dashboard](https://vercel.com/dashboard)**.
2. Click **"Add New..."** -> **"Project"**.
3. Import your GitHub repository `ai-code-assistant`.
4. Configure the project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click **Edit** and choose `frontend`
   - **Build Command**: `npm run build` (or default `vite build`)
   - **Output Directory**: `dist`
5. Expand the **"Environment Variables"** section and add:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://ai-code-backend-xxxx.onrender.com` *(your Render backend URL from Step 1)*
6. Click **"Deploy"**.

Vercel will build and deploy the React frontend in ~30 seconds, connected to your Render backend with real-time SSE streaming!

---

## 🐳 Part 2: Deploying via Docker Compose (VPS)

Ideal for single-server production on AWS EC2, DigitalOcean Droplets, Hetzner Cloud, Linode, or GCP Compute Engine.

### Server Requirements

| Component | Minimum | Recommended |
| :--- | :--- | :--- |
| **OS** | Ubuntu 22.04 / 24.04 LTS | Ubuntu 24.04 LTS |
| **CPU** | 2 vCPUs | 4 vCPUs |
| **RAM** | 4 GB | 8 GB |
| **Storage** | 20 GB SSD | 40 GB NVMe SSD |

### 1-Click Deployment Script

1. **SSH into your server**:
   ```bash
   ssh root@YOUR_SERVER_IP
   ```

2. **Clone and deploy**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/ai-code-assistant.git /opt/ai-code-assistant
   cd /opt/ai-code-assistant
   chmod +x deploy.sh
   ./deploy.sh
   ```
   *The script automatically installs Docker, configures `.env`, and launches all containerized services.*

### Manual Docker Compose

```bash
cp .env.example .env
# Edit .env and put your GEMINI_API_KEY
docker compose up --build -d
```

---

## 🔒 Security & Custom Domain with Free SSL

### Firewall Configuration (UFW)
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp     # SSH
sudo ufw allow 80/tcp     # HTTP
sudo ufw allow 443/tcp    # HTTPS
sudo ufw enable
```

### Nginx Reverse Proxy with Let's Encrypt (Certbot)
If you point a domain (e.g. `code.yourdomain.com`) to your server:

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
```

Create `/etc/nginx/sites-available/ai-assistant`:
```nginx
server {
    server_name code.yourdomain.com;
    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Disable buffering for real-time SSE token streaming
        proxy_buffering off;
        proxy_cache off;
        proxy_set_header X-Accel-Buffering no;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

Enable site and activate SSL:
```bash
sudo ln -s /etc/nginx/sites-available/ai-assistant /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d code.yourdomain.com
```

---

## 🔄 Daily Operations & Monitoring

| Action | Command |
| :--- | :--- |
| **Check Container Status** | `docker compose ps` |
| **View Live Logs** | `docker compose logs -f` |
| **Restart Stack** | `docker compose restart` |
| **Update to Latest Code** | `git pull && docker compose up --build -d` |
| **Stop All Containers** | `docker compose down` |
