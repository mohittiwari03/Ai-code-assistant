import os
import glob
from datetime import datetime
from typing import Dict, Any, List
from fastapi import APIRouter, HTTPException, Header
from app.schemas.models import IndexRequest, IndexStatusResponse, ParsedFile, DependencyGraph
from app.parser.tree_sitter_parser import ASTParser, detect_language
from app.parser.chunker import CodeChunker
from app.graph.dependency_analyzer import DependencyAnalyzer
from app.embeddings.vector_store import vector_store

router = APIRouter(prefix="/api/index", tags=["Indexing"])

# In-memory index cache: project_id -> { "parsed_files": [...], "graph": ..., "stats": ... }
INDEX_CACHE: Dict[str, Dict[str, Any]] = {}

IGNORED_DIRS = {".git", "node_modules", "venv", "__pycache__", "dist", "build", ".next", ".cache", ".idea", ".vscode"}
IGNORED_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".pdf", ".zip", ".tar", ".gz", ".lock", ".woff", ".woff2", ".ttf", ".eot"}

@router.post("", response_model=IndexStatusResponse)
async def index_repository(req: IndexRequest, x_gemini_key: str = Header(default="")):
    repo_path = req.repo_path
    if not os.path.exists(repo_path):
        raise HTTPException(status_code=400, detail=f"Repository path does not exist: {repo_path}")

    parsed_files: List[ParsedFile] = []
    all_chunks = []
    language_counts: Dict[str, int] = {}
    total_symbols = 0

    for root, dirs, files in os.walk(repo_path):
        # Filter ignored directories in place
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]

        for file in files:
            _, ext = os.path.splitext(file.lower())
            if ext in IGNORED_EXTS:
                continue

            full_file_path = os.path.join(root, file)
            # Relative path within project
            rel_file_path = os.path.relpath(full_file_path, repo_path).replace("\\", "/")

            # Skip huge files > 1MB
            try:
                if os.path.getsize(full_file_path) > 1024 * 1024:
                    continue
                with open(full_file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
            except Exception:
                continue

            lang = detect_language(rel_file_path)
            language_counts[lang] = language_counts.get(lang, 0) + 1

            parsed_file = ASTParser.parse_file(rel_file_path, content)
            chunks = CodeChunker.chunk_file(parsed_file, content)
            parsed_file.chunks = chunks

            total_symbols += len(parsed_file.symbols)
            all_chunks.extend(chunks)
            parsed_files.append(parsed_file)

    # Build Dependency Graph
    dep_graph = DependencyAnalyzer.build_graph(req.project_id, parsed_files)

    # Index in Vector Store
    vector_store.index_project(req.project_id, all_chunks, api_key=x_gemini_key)

    # Save to local cache
    INDEX_CACHE[req.project_id] = {
        "parsed_files": parsed_files,
        "graph": dep_graph,
        "total_files": len(parsed_files),
        "total_chunks": len(all_chunks),
        "total_symbols": total_symbols,
        "languages": language_counts,
        "indexed_at": datetime.utcnow().isoformat()
    }

    return IndexStatusResponse(
        project_id=req.project_id,
        status="completed",
        total_files=len(parsed_files),
        total_chunks=len(all_chunks),
        total_symbols=total_symbols,
        languages=language_counts,
        indexed_at=INDEX_CACHE[req.project_id]["indexed_at"]
    )

@router.get("/{project_id}/status", response_model=IndexStatusResponse)
async def get_index_status(project_id: str):
    if project_id not in INDEX_CACHE:
        raise HTTPException(status_code=404, detail="Project index not found")
    
    data = INDEX_CACHE[project_id]
    return IndexStatusResponse(
        project_id=project_id,
        status="completed",
        total_files=data["total_files"],
        total_chunks=data["total_chunks"],
        total_symbols=data["total_symbols"],
        languages=data["languages"],
        indexed_at=data["indexed_at"]
    )

@router.get("/{project_id}/files")
async def get_project_parsed_files(project_id: str):
    if project_id not in INDEX_CACHE:
        return []
    return [
        {
            "file_path": pf.file_path,
            "language": pf.language,
            "total_lines": pf.total_lines,
            "symbols_count": len(pf.symbols),
            "symbols": [s.model_dump() for s in pf.symbols]
        }
        for pf in INDEX_CACHE[project_id]["parsed_files"]
    ]

@router.get("/{project_id}/graph", response_model=DependencyGraph)
async def get_project_graph(project_id: str):
    if project_id not in INDEX_CACHE:
        raise HTTPException(status_code=404, detail="Project graph not found")
    return INDEX_CACHE[project_id]["graph"]
