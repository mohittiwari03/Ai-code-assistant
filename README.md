# 🚀 Antigravity AI Codebase Assistant

A production-grade, full-stack **AI Codebase Assistant** engineered for deep code understanding, semantic search, interactive architecture visualization, automated bug & vulnerability scanning, unit test generation, and real-time streaming RAG with exact line-number source citations in Monaco Editor.

---

## 🏗️ System Architecture

```mermaid
graph TD
    A[React + Vite Frontend\nTailwind CSS, Monaco Editor] -->|REST / SSE Streaming| B[Node.js + Express Gateway]
    B -->|Projects & Chat Persistence| C[(MongoDB / JSON Store)]
    B -->|Job Queue & Cache| D[(Redis / BullMQ)]
    B -->|Repo Clone / Ingestion| E[Git / GitHub API / ZIP]
    B -->|AI Tasks & Token Streams| F[Python FastAPI AI Service]
    
    F -->|AST Parsing & Symbol Extractor| G[Tree-sitter Engine]
    F -->|Dense Vectors| H[Gemini text-embedding-004]
    F -->|Vector Storage & Hybrid Index| I[(Qdrant / Memory Store)]
    F -->|Multi-Step Reasoning Agent| J[LangGraph Agent]
    J -->|Code Comprehension & Gen| K[Gemini 2.5 Flash / 1.5 Pro]
    J -->|SSE Stream with Source Citations| B
    B -->|Real-time Token Stream| A
```

---

## ✨ Key Capabilities

1. **Repository Ingestion & Indexing Engine**:
   - Ingest from public/private **GitHub URLs**, **ZIP archives**, or load a **Prebuilt Auth Microservice Demo**.
   - Language-aware AST symbol parsing (Classes, Functions, Interfaces, Methods, Imports, Exports) using **Tree-sitter**.
   - Semantic chunking that adheres to logical function/class boundaries rather than arbitrary token cuts.

2. **Semantic & Hybrid Code Search**:
   - Dense vector embeddings via **Google Gemini `text-embedding-004`**.
   - Hybrid ranking combining vector cosine similarity with BM25 keyword matching and symbol name boosts.
   - Powered by **Qdrant Vector DB** with seamless high-performance local fallback.

3. **Interactive IDE & Citation Navigation**:
   - **Monaco Code Editor** with multi-tabs, syntax highlighting, diff viewer, and read-only/edit toggle.
   - **Clickable Source Citations**: AI responses cite exact source files and line ranges (e.g. `src/auth/jwt.ts#L12-L34`). Clicking any citation automatically opens the file and highlights the lines in Monaco with a glowing indicator!

4. **Architecture & Dependency Graph Visualizer**:
   - Builds complete module import/export directed graphs.
   - Identifies circular dependency cycles, in-degree/out-degree statistics, and file metrics.
   - Click any module to inspect its dependencies and jump right to the code.

5. **AI Code Intelligence Suite**:
   - **Bug & Vulnerability Scanner**: Audits code for security risks, race conditions, edge-case crashes, and anti-patterns with actionable code fixes.
   - **Unit Test Generator**: Generates comprehensive test suites for Jest/Vitest, PyTest, Go test, and JUnit with 1-click copy & save.
   - **Code Refactor & Optimizer**: Refactors code for SOLID principles, readability, and reduced cyclomatic complexity.

---

## ⚡ Quick Start

### 1. Zero-Friction Local Run (No Docker required)

```bash
# 1. Start Python AI Service
cd ai-service
.\venv\Scripts\python.exe -m uvicorn app.main:app --port 8000 --reload

# 2. Start Node.js Backend Gateway (in a second terminal)
cd backend
npm run dev

# 3. Start React Frontend (in a third terminal)
cd frontend
npm run dev
```
Open **`http://localhost:3000`** in your browser!

### 2. Full Containerized Stack with Docker Compose

```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env
docker compose up --build
```
Open **`http://localhost:3000`** to access the complete containerized stack (Frontend, Backend, AI Service, Qdrant, MongoDB, Redis).

---

## 🔑 Configuration

You can configure your **Google Gemini API Key** in two ways:
1. Set `GEMINI_API_KEY=your_key` in `.env`
2. Or click the **Settings icon (⚙️)** in the top right corner of the web interface and enter your key directly.

---

## 🌐 Production Cloud Deployment

For deploying to Cloud VPS (AWS EC2, DigitalOcean, Hetzner, Linode, GCP) with automated setup, custom domain mapping, SSL certificates, and firewall security:

👉 **[Read the Full Production Deployment Guide](file:///c:/AI-ML/ai-code-assistant/DEPLOYMENT.md)**

```bash
# On your Linux VPS:
chmod +x deploy.sh
./deploy.sh
```

