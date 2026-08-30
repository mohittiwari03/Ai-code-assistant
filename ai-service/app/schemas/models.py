from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum

class SymbolType(str, Enum):
    CLASS = "class"
    INTERFACE = "interface"
    FUNCTION = "function"
    METHOD = "method"
    VARIABLE = "variable"
    IMPORT = "import"
    EXPORT = "export"
    TYPE_ALIAS = "type_alias"
    STRUCT = "struct"
    ENUM = "enum"

class SymbolNode(BaseModel):
    name: str
    symbol_type: SymbolType
    start_line: int
    end_line: int
    signature: Optional[str] = None
    docstring: Optional[str] = None
    parent_scope: Optional[str] = None
    children: List["SymbolNode"] = Field(default_factory=list)

class CodeChunk(BaseModel):
    chunk_id: str
    file_path: str
    language: str
    content: str
    start_line: int
    end_line: int
    symbol_name: Optional[str] = None
    symbol_type: Optional[str] = None
    parent_scope: Optional[str] = None
    tokens: Optional[int] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)

class ParsedFile(BaseModel):
    file_path: str
    language: str
    total_lines: int
    symbols: List[SymbolNode] = Field(default_factory=list)
    imports: List[str] = Field(default_factory=list)
    exports: List[str] = Field(default_factory=list)
    chunks: List[CodeChunk] = Field(default_factory=list)

class IndexRequest(BaseModel):
    project_id: str
    repo_path: str
    branch: Optional[str] = "main"
    force_reindex: Optional[bool] = False

class IndexStatusResponse(BaseModel):
    project_id: str
    status: str
    total_files: int
    total_chunks: int
    total_symbols: int
    languages: Dict[str, int]
    indexed_at: str

class Citation(BaseModel):
    file_path: str
    start_line: int
    end_line: int
    snippet: str
    symbol_name: Optional[str] = None
    relevance_score: Optional[float] = None

class SearchQuery(BaseModel):
    project_id: str
    query: str
    limit: Optional[int] = 10
    file_filter: Optional[str] = None
    language_filter: Optional[str] = None

class SearchResultItem(BaseModel):
    chunk_id: str
    file_path: str
    language: str
    content: str
    start_line: int
    end_line: int
    symbol_name: Optional[str] = None
    score: float
    highlight: Optional[str] = None

class SearchResponse(BaseModel):
    query: str
    total_results: int
    results: List[SearchResultItem]

class ChatMessage(BaseModel):
    role: str # "user", "assistant", "system"
    content: str
    citations: Optional[List[Citation]] = None
    thought_steps: Optional[List[str]] = None

class AgentChatRequest(BaseModel):
    project_id: str
    query: str
    conversation_id: Optional[str] = None
    history: Optional[List[ChatMessage]] = Field(default_factory=list)
    active_file: Optional[str] = None
    selected_code: Optional[str] = None
    model: Optional[str] = None
    temperature: Optional[float] = 0.2

class GraphNode(BaseModel):
    id: str
    label: str
    type: str # "file", "directory", "module", "external"
    file_path: str
    language: Optional[str] = None
    lines: Optional[int] = 0
    symbols_count: Optional[int] = 0
    in_degree: Optional[int] = 0
    out_degree: Optional[int] = 0

class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    type: str # "import", "call", "contains"
    label: Optional[str] = None

class DependencyGraph(BaseModel):
    project_id: str
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    stats: Dict[str, Any]

class BugScanRequest(BaseModel):
    project_id: str
    file_path: Optional[str] = None
    code_content: Optional[str] = None

class TestGenRequest(BaseModel):
    project_id: str
    file_path: str
    code_snippet: Optional[str] = None
    test_framework: Optional[str] = "pytest/jest"

class RefactorRequest(BaseModel):
    project_id: str
    file_path: str
    code_snippet: str
    instruction: Optional[str] = "Improve readability, reduce complexity, and optimize performance."
