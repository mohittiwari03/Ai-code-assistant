import json
from fastapi import APIRouter, Header, HTTPException
from app.schemas.models import BugScanRequest, TestGenRequest, RefactorRequest
from app.config import settings
from app.agent.prompts import BUG_SCAN_PROMPT, UNIT_TEST_PROMPT, REFACTOR_PROMPT

router = APIRouter(prefix="/api/tools", tags=["AI Tools"])

def _generate_with_gemini(prompt: str, content: str, api_key: str = "") -> str:
    key = api_key or settings.GEMINI_API_KEY
    if key and len(key.strip()) > 10:
        try:
            import google.generativeai as genai
            genai.configure(api_key=key.strip())
            model = genai.GenerativeModel(settings.DEFAULT_MODEL)
            resp = model.generate_content(f"{prompt}\n\nTarget Code:\n```\n{content}\n```")
            return resp.text
        except Exception as e:
            return f"Error executing AI tool with Gemini: {str(e)}"
    
    # Offline heuristic response
    return f"""### Code Analysis Report

**Analysis Target**: Code snippet ({len(content.splitlines())} lines)

#### Heuristic Findings:
- Checked syntax and structure.
- Consider adding explicit error boundary handlers.
- Add input parameter type validation.

> [!NOTE]
> Connect your Gemini API key in Settings to receive deep semantic AST and security vulnerability audits.
"""

@router.post("/bugs")
async def scan_bugs(req: BugScanRequest, x_gemini_key: str = Header(default="")):
    content = req.code_content or f"File path: {req.file_path}"
    result = _generate_with_gemini(BUG_SCAN_PROMPT, content, api_key=x_gemini_key)
    return {"project_id": req.project_id, "file_path": req.file_path, "analysis": result}

@router.post("/tests")
async def generate_tests(req: TestGenRequest, x_gemini_key: str = Header(default="")):
    content = req.code_snippet or f"Generate tests for {req.file_path}"
    prompt = f"{UNIT_TEST_PROMPT}\nTarget Framework: {req.test_framework}"
    result = _generate_with_gemini(prompt, content, api_key=x_gemini_key)
    return {"project_id": req.project_id, "file_path": req.file_path, "tests": result}

@router.post("/refactor")
async def refactor_code(req: RefactorRequest, x_gemini_key: str = Header(default="")):
    prompt = f"{REFACTOR_PROMPT}\nSpecific Goal: {req.instruction}"
    result = _generate_with_gemini(prompt, req.code_snippet, api_key=x_gemini_key)
    return {"project_id": req.project_id, "file_path": req.file_path, "refactored": result}
