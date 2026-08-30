from fastapi import APIRouter, Header
from app.schemas.models import SearchQuery, SearchResponse
from app.embeddings.vector_store import vector_store

router = APIRouter(prefix="/api/search", tags=["Search"])

@router.post("", response_model=SearchResponse)
async def search_code(req: SearchQuery, x_gemini_key: str = Header(default="")):
    results = vector_store.search(
        project_id=req.project_id,
        query=req.query,
        limit=req.limit or 10,
        file_filter=req.file_filter,
        language_filter=req.language_filter,
        api_key=x_gemini_key
    )
    return SearchResponse(
        query=req.query,
        total_results=len(results),
        results=results
    )
