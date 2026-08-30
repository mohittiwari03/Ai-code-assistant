import os
import json
import math
import re
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from app.config import settings
from app.schemas.models import CodeChunk, SearchResultItem

class VectorStore:
    def __init__(self):
        self.chunks_by_project: Dict[str, List[CodeChunk]] = {}
        self.vectors_by_project: Dict[str, np.ndarray] = {}
        self.qdrant_client = None
        self._init_qdrant()

    def _init_qdrant(self):
        try:
            from qdrant_client import QdrantClient
            self.qdrant_client = QdrantClient(host=settings.QDRANT_HOST, port=settings.QDRANT_PORT, timeout=2.0)
            # Test connection
            self.qdrant_client.get_collections()
            print(f"[VectorStore] Connected to Qdrant at {settings.QDRANT_HOST}:{settings.QDRANT_PORT}")
        except Exception:
            self.qdrant_client = None
            print("[VectorStore] Qdrant not detected. Using high-performance in-memory hybrid vector store.")

    def get_embedding(self, text: str, api_key: Optional[str] = None) -> np.ndarray:
        key = api_key or settings.GEMINI_API_KEY
        if key and len(key.strip()) > 10:
            try:
                import google.generativeai as genai
                genai.configure(api_key=key.strip())
                res = genai.embed_content(
                    model=settings.EMBEDDING_MODEL,
                    content=text[:2000],
                    task_type="retrieval_document"
                )
                vec = np.array(res['embedding'], dtype=np.float32)
                norm = np.linalg.norm(vec)
                return vec / norm if norm > 0 else vec
            except Exception as e:
                print(f"[VectorStore] Gemini embedding warning: {e}. Falling back to lexical embedding.")

        # High-dimension lexical / character-token n-gram embedding fallback (384 dimensions)
        return self._generate_lexical_embedding(text)

    def _generate_lexical_embedding(self, text: str, dim: int = 384) -> np.ndarray:
        vec = np.zeros(dim, dtype=np.float32)
        words = re.findall(r"[A-Za-z0-9_]+", text.lower())
        if not words:
            return vec

        for word in words:
            # Word hash
            h = hash(word) % dim
            vec[h] += 1.0
            # Sub-word 3-grams
            if len(word) >= 3:
                for i in range(len(word) - 2):
                    sub = word[i:i+3]
                    sub_h = hash(sub) % dim
                    vec[sub_h] += 0.3

        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec

    def index_project(self, project_id: str, chunks: List[CodeChunk], api_key: Optional[str] = None):
        self.chunks_by_project[project_id] = chunks
        if not chunks:
            self.vectors_by_project[project_id] = np.zeros((0, 384), dtype=np.float32)
            return

        embeddings_list = []
        for c in chunks:
            # Prepare rich context string for embedding
            repr_text = f"File: {c.file_path}\nSymbol: {c.symbol_name or ''}\nType: {c.symbol_type or ''}\n\n{c.content}"
            emb = self.get_embedding(repr_text, api_key=api_key)
            embeddings_list.append(emb)

        mat = np.vstack(embeddings_list)
        self.vectors_by_project[project_id] = mat
        print(f"[VectorStore] Indexed {len(chunks)} chunks for project {project_id} (Matrix shape: {mat.shape})")

    def search(self, project_id: str, query: str, limit: int = 10, file_filter: Optional[str] = None, language_filter: Optional[str] = None, api_key: Optional[str] = None) -> List[SearchResultItem]:
        chunks = self.chunks_by_project.get(project_id, [])
        if not chunks or project_id not in self.vectors_by_project:
            return []

        vectors = self.vectors_by_project[project_id]
        if vectors.shape[0] == 0:
            return []

        query_vec = self.get_embedding(query, api_key=api_key)
        # Cosine similarity matrix multiplication
        dense_scores = np.dot(vectors, query_vec)

        # Lexical BM25-style keyword matching boost
        query_terms = [t.lower() for t in re.findall(r"[A-Za-z0-9_]+", query) if len(t) > 1]
        
        scored_results: List[SearchResultItem] = []
        for idx, chunk in enumerate(chunks):
            if file_filter and file_filter.lower() not in chunk.file_path.lower():
                continue
            if language_filter and language_filter.lower() != chunk.language.lower():
                continue

            dense_score = float(dense_scores[idx]) if idx < len(dense_scores) else 0.0
            
            # Keyword score
            content_lower = chunk.content.lower()
            keyword_score = 0.0
            for term in query_terms:
                if term in content_lower:
                    keyword_score += 0.15
                if chunk.symbol_name and term in chunk.symbol_name.lower():
                    keyword_score += 0.4
                if term in chunk.file_path.lower():
                    keyword_score += 0.25

            final_score = (dense_score * 0.6) + (min(1.0, keyword_score) * 0.4)

            scored_results.append(SearchResultItem(
                chunk_id=chunk.chunk_id,
                file_path=chunk.file_path,
                language=chunk.language,
                content=chunk.content,
                start_line=chunk.start_line,
                end_line=chunk.end_line,
                symbol_name=chunk.symbol_name,
                score=round(final_score, 4),
                highlight=None
            ))

        scored_results.sort(key=lambda x: x.score, reverse=True)
        return scored_results[:limit]

vector_store = VectorStore()
