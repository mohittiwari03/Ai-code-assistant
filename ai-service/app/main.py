import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import index_router, query_router, agent_router, tools_router

app = FastAPI(
    title="Antigravity AI Codebase Assistant - AI Service",
    description="Python FastAPI Service for AST Parsing, Tree-sitter Code Chunking, Gemini Embeddings, Qdrant Search, and LangGraph Agent",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(index_router.router)
app.include_router(query_router.router)
app.include_router(agent_router.router)
app.include_router(tools_router.router)

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "AI Codebase Assistant AI Engine",
        "version": "1.0.0",
        "gemini_configured": bool(settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY) > 10),
        "embedding_model": settings.EMBEDDING_MODEL,
        "default_model": settings.DEFAULT_MODEL
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
