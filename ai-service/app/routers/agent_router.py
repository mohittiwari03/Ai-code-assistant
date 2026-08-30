from fastapi import APIRouter, Header
from fastapi.responses import StreamingResponse
from app.schemas.models import AgentChatRequest
from app.agent.langgraph_agent import CodeAgent

router = APIRouter(prefix="/api/agent", tags=["Agent"])

@router.post("/chat")
async def chat_with_agent(req: AgentChatRequest, x_gemini_key: str = Header(default="")):
    event_generator = CodeAgent.stream_chat(req, api_key=x_gemini_key)
    return StreamingResponse(
        event_generator,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
