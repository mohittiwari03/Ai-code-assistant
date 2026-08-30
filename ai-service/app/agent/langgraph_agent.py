import json
import re
import asyncio
from typing import AsyncGenerator, List, Dict, Any, Optional
from app.config import settings
from app.schemas.models import AgentChatRequest, Citation, SearchResultItem
from app.embeddings.vector_store import vector_store
from app.agent.prompts import SYSTEM_CODE_ASSISTANT_PROMPT, BUG_SCAN_PROMPT, UNIT_TEST_PROMPT, REFACTOR_PROMPT

class CodeAgent:
    @staticmethod
    async def stream_chat(request: AgentChatRequest, api_key: Optional[str] = None) -> AsyncGenerator[str, None]:
        key = api_key or settings.GEMINI_API_KEY
        project_id = request.project_id
        query = request.query

        # Step 1: Emit initial agent thought
        yield f"data: {json.dumps({'type': 'thought', 'data': f'Analyzing user request: \"{query}\"...'})}\n\n"
        await asyncio.sleep(0.05)

        # Step 2: Retrieve relevant code chunks from Vector Store
        search_results: List[SearchResultItem] = vector_store.search(
            project_id=project_id,
            query=query,
            limit=6,
            api_key=key
        )

        citations: List[Citation] = []
        context_blocks: List[str] = []

        if search_results:
            yield f"data: {json.dumps({'type': 'thought', 'data': f'Retrieved {len(search_results)} relevant code snippets from repository index.'})}\n\n"
            for res in search_results:
                citation = Citation(
                    file_path=res.file_path,
                    start_line=res.start_line,
                    end_line=res.end_line,
                    snippet=res.content[:200],
                    symbol_name=res.symbol_name,
                    relevance_score=res.score
                )
                citations.append(citation)
                context_blocks.append(
                    f"--- File: {res.file_path} (Lines {res.start_line}-{res.end_line}) | Symbol: {res.symbol_name or 'N/A'} ---\n{res.content}\n"
                )
        else:
            yield f"data: {json.dumps({'type': 'thought', 'data': 'No vector chunks matched directly; searching codebase symbols and active file context...'})}\n\n"

        # Step 3: Add active file and selection context if provided
        if request.active_file:
            active_info = f"--- Active Editor File: {request.active_file} ---\n"
            if request.selected_code:
                active_info += f"User Selected Code:\n{request.selected_code}\n"
            context_blocks.insert(0, active_info)

        full_context = "\n\n".join(context_blocks)

        # Step 4: Build prompt with conversation history
        prompt_parts = [
            f"Codebase Context:\n{full_context if full_context else 'No indexed files currently open.'}\n",
            f"User Query: {query}\n",
            "Please answer thoroughly with explanations, code examples, and explicit citations formatted like [path/to/file.ext#L10-L30]."
        ]
        
        full_prompt = "\n".join(prompt_parts)

        # Step 5: Generate response using Gemini (or fallback simulator if no key)
        if key and len(key.strip()) > 10:
            try:
                import google.generativeai as genai
                genai.configure(api_key=key.strip())
                model_name = request.model or settings.DEFAULT_MODEL
                model = genai.GenerativeModel(
                    model_name=model_name,
                    system_instruction=SYSTEM_CODE_ASSISTANT_PROMPT
                )

                # Prepare history for chat
                chat_session = model.start_chat(history=[])
                for msg in (request.history or [])[-6:]:
                    role = "user" if msg.role == "user" else "model"
                    chat_session.history.append({"role": role, "parts": [msg.content]})

                response_stream = chat_session.send_message(full_prompt, stream=True)

                yield f"data: {json.dumps({'type': 'thought', 'data': f'Streaming response using {model_name}...'})}\n\n"

                accumulated_text = ""
                for chunk in response_stream:
                    text_chunk = chunk.text
                    accumulated_text += text_chunk
                    yield f"data: {json.dumps({'type': 'chunk', 'data': text_chunk})}\n\n"
                    await asyncio.sleep(0.01)

                # Parse any additional inline citations from LLM output
                extra_citations = CodeAgent._extract_inline_citations(accumulated_text)
                for ec in extra_citations:
                    if not any(c.file_path == ec.file_path and c.start_line == ec.start_line for c in citations):
                        citations.append(ec)

            except Exception as e:
                yield f"data: {json.dumps({'type': 'chunk', 'data': f'Error from AI model: {str(e)}\n\nFalling back to local code assistant response.'})}\n\n"
                async for chunk_event in CodeAgent._stream_local_fallback(query, search_results, citations):
                    yield chunk_event
        else:
            # Fallback simulated intelligent response for local offline test-drive
            async for chunk_event in CodeAgent._stream_local_fallback(query, search_results, citations):
                yield chunk_event

        # Final message with citations payload
        citations_payload = [c.model_dump() for c in citations]
        yield f"data: {json.dumps({'type': 'done', 'citations': citations_payload})}\n\n"

    @staticmethod
    def _extract_inline_citations(text: str) -> List[Citation]:
        citations = []
        # Pattern: [path/to/file.ts#L10-L25] or [path/file.py#L15]
        pattern = r"\[([A-Za-z0-9_\-./\\]+)#L(\d+)(?:-L?(\d+))?\]"
        matches = re.findall(pattern, text)
        for m in matches:
            fpath = m[0]
            start_l = int(m[1])
            end_l = int(m[2]) if m[2] else start_l + 10
            citations.append(Citation(
                file_path=fpath,
                start_line=start_l,
                end_line=end_l,
                snippet=f"Referenced code in {fpath}"
            ))
        return citations

    @staticmethod
    async def _stream_local_fallback(query: str, search_results: List[SearchResultItem], citations: List[Citation]) -> AsyncGenerator[str, None]:
        yield f"data: {json.dumps({'type': 'thought', 'data': 'Synthesizing response from local AST index and retrieved code chunks...'})}\n\n"
        await asyncio.sleep(0.05)

        intro = f"### Codebase Analysis\n\nI have analyzed your request regarding **`{query}`**.\n\n"
        yield f"data: {json.dumps({'type': 'chunk', 'data': intro})}\n\n"
        await asyncio.sleep(0.05)

        if search_results:
            results_text = "#### Relevant Files & Code Locations:\n"
            for res in search_results[:3]:
                results_text += f"- **[`{res.file_path}#L{res.start_line}-L{res.end_line}`]** (`{res.symbol_name or 'module'}`)\n"
                results_text += f"```\n{res.content[:300]}\n```\n\n"
            yield f"data: {json.dumps({'type': 'chunk', 'data': results_text})}\n\n"
        else:
            no_match_text = "No indexed files directly matched the query yet. Please ingest a repository or open a file in the editor.\n\n"
            yield f"data: {json.dumps({'type': 'chunk', 'data': no_match_text})}\n\n"

        summary = "> [!TIP]\n> Set your `GEMINI_API_KEY` in the top-right Settings menu or in `.env` to enable full real-time Gemini 2.5 Flash / Pro reasoning and conversational code generation.\n"
        yield f"data: {json.dumps({'type': 'chunk', 'data': summary})}\n\n"
