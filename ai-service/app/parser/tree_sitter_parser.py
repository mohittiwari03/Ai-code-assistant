import os
import re
from typing import List, Dict, Any, Optional, Tuple
from app.schemas.models import SymbolNode, SymbolType, ParsedFile

import importlib

# Try to initialize tree-sitter grammars if available
TREE_SITTER_AVAILABLE = False
parsers: Dict[str, Any] = {}

try:
    ts_module = importlib.import_module("tree_sitter")
    Language = getattr(ts_module, "Language")
    Parser = getattr(ts_module, "Parser")

    ts_py = importlib.import_module("tree_sitter_python")
    ts_js = importlib.import_module("tree_sitter_javascript")
    ts_ts = importlib.import_module("tree_sitter_typescript")

    PY_LANGUAGE = Language(ts_py.language())
    JS_LANGUAGE = Language(ts_js.language())
    TS_LANGUAGE = Language(ts_ts.language_typescript())
    TSX_LANGUAGE = Language(ts_ts.language_tsx())

    parsers["python"] = Parser(PY_LANGUAGE)
    parsers["javascript"] = Parser(JS_LANGUAGE)
    parsers["typescript"] = Parser(TS_LANGUAGE)
    parsers["tsx"] = Parser(TSX_LANGUAGE)

    TREE_SITTER_AVAILABLE = True
except Exception as e:
    # Graceful fallback to regex-based AST parser
    print(f"Tree-sitter initialization note: {e}. Using regex/lexical AST fallback engine.")

EXTENSION_LANGUAGE_MAP = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "tsx",
    ".go": "go",
    ".java": "java",
    ".rs": "rust",
    ".cpp": "cpp",
    ".c": "c",
    ".h": "c",
    ".hpp": "cpp",
    ".cs": "csharp",
    ".rb": "ruby",
    ".php": "php",
    ".html": "html",
    ".css": "css",
    ".json": "json",
    ".md": "markdown",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".sql": "sql"
}

def detect_language(file_path: str) -> str:
    _, ext = os.path.splitext(file_path.lower())
    return EXTENSION_LANGUAGE_MAP.get(ext, "plaintext")

class ASTParser:
    @staticmethod
    def parse_file(file_path: str, code_content: str) -> ParsedFile:
        language = detect_language(file_path)
        lines = code_content.splitlines()
        total_lines = len(lines)

        symbols: List[SymbolNode] = []
        imports: List[str] = []
        exports: List[str] = []

        if TREE_SITTER_AVAILABLE and language in parsers:
            try:
                symbols, imports, exports = ASTParser._parse_with_tree_sitter(language, code_content, lines)
            except Exception as e:
                symbols, imports, exports = ASTParser._parse_with_regex(language, code_content, lines)
        else:
            symbols, imports, exports = ASTParser._parse_with_regex(language, code_content, lines)

        return ParsedFile(
            file_path=file_path,
            language=language,
            total_lines=total_lines,
            symbols=symbols,
            imports=imports,
            exports=exports,
            chunks=[]
        )

    @staticmethod
    def _parse_with_tree_sitter(language: str, code_content: str, lines: List[str]) -> Tuple[List[SymbolNode], List[str], List[str]]:
        parser = parsers[language]
        tree = parser.parse(bytes(code_content, "utf8"))
        root_node = tree.root_node

        symbols: List[SymbolNode] = []
        imports: List[str] = []
        exports: List[str] = []

        def traverse(node, parent_scope: Optional[str] = None):
            node_type = node.type
            start_row = node.start_point.row + 1
            end_row = node.end_point.row + 1

            if language == "python":
                if node_type == "class_definition":
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "UnknownClass"
                    sym = SymbolNode(
                        name=name,
                        symbol_type=SymbolType.CLASS,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"class {name}",
                        parent_scope=parent_scope
                    )
                    symbols.append(sym)
                    for child in node.children:
                        traverse(child, parent_scope=name)
                    return

                elif node_type == "function_definition":
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "anonymous"
                    sym_type = SymbolType.METHOD if parent_scope else SymbolType.FUNCTION
                    sym = SymbolNode(
                        name=name,
                        symbol_type=sym_type,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"def {name}(...)",
                        parent_scope=parent_scope
                    )
                    symbols.append(sym)
                    for child in node.children:
                        traverse(child, parent_scope=f"{parent_scope}.{name}" if parent_scope else name)
                    return

                elif node_type in ("import_statement", "import_from_statement"):
                    imports.append(node.text.decode("utf8").strip())
                    return

            elif language in ("javascript", "typescript", "tsx"):
                if node_type in ("class_declaration", "class"):
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "AnonymousClass"
                    sym = SymbolNode(
                        name=name,
                        symbol_type=SymbolType.CLASS,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"class {name}",
                        parent_scope=parent_scope
                    )
                    symbols.append(sym)
                    for child in node.children:
                        traverse(child, parent_scope=name)
                    return

                elif node_type in ("function_declaration", "method_definition", "arrow_function", "function"):
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "anonymous"
                    if node_type == "arrow_function" and node.parent and node.parent.type == "variable_declarator":
                        var_name_node = node.parent.child_by_field_name("name")
                        if var_name_node:
                            name = var_name_node.text.decode("utf8")
                    
                    sym_type = SymbolType.METHOD if parent_scope else SymbolType.FUNCTION
                    sym = SymbolNode(
                        name=name,
                        symbol_type=sym_type,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"function {name}(...)",
                        parent_scope=parent_scope
                    )
                    symbols.append(sym)
                    for child in node.children:
                        traverse(child, parent_scope=f"{parent_scope}.{name}" if parent_scope else name)
                    return

                elif node_type == "interface_declaration":
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "UnknownInterface"
                    symbols.append(SymbolNode(
                        name=name,
                        symbol_type=SymbolType.INTERFACE,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"interface {name}",
                        parent_scope=parent_scope
                    ))
                    return

                elif node_type == "type_alias_declaration":
                    name_node = node.child_by_field_name("name")
                    name = name_node.text.decode("utf8") if name_node else "UnknownType"
                    symbols.append(SymbolNode(
                        name=name,
                        symbol_type=SymbolType.TYPE_ALIAS,
                        start_line=start_row,
                        end_line=end_row,
                        signature=f"type {name}",
                        parent_scope=parent_scope
                    ))
                    return

                elif node_type == "import_statement":
                    imports.append(node.text.decode("utf8").strip())
                    return

                elif node_type == "export_statement":
                    exports.append(node.text.decode("utf8").strip())

            for child in node.children:
                traverse(child, parent_scope)

        traverse(root_node)
        return symbols, imports, exports

    @staticmethod
    def _parse_with_regex(language: str, code_content: str, lines: List[str]) -> Tuple[List[SymbolNode], List[str], List[str]]:
        symbols: List[SymbolNode] = []
        imports: List[str] = []
        exports: List[str] = []

        # Patterns for Python
        if language == "python":
            for i, line in enumerate(lines):
                ln = i + 1
                stripped = line.strip()
                # Imports
                if stripped.startswith("import ") or stripped.startswith("from "):
                    imports.append(stripped)
                # Classes
                match_class = re.match(r"^\s*class\s+([A-Za-z0-9_]+)", line)
                if match_class:
                    symbols.append(SymbolNode(
                        name=match_class.group(1),
                        symbol_type=SymbolType.CLASS,
                        start_line=ln,
                        end_line=min(ln + 20, len(lines)),
                        signature=stripped
                    ))
                # Functions
                match_def = re.match(r"^\s*(?:async\s+)?def\s+([A-Za-z0-9_]+)\s*\(", line)
                if match_def:
                    symbols.append(SymbolNode(
                        name=match_def.group(1),
                        symbol_type=SymbolType.FUNCTION,
                        start_line=ln,
                        end_line=min(ln + 15, len(lines)),
                        signature=stripped
                    ))

        # Patterns for JS / TS / TSX
        elif language in ("javascript", "typescript", "tsx"):
            for i, line in enumerate(lines):
                ln = i + 1
                stripped = line.strip()
                if stripped.startswith("import "):
                    imports.append(stripped)
                if stripped.startswith("export "):
                    exports.append(stripped)

                # Class
                match_class = re.search(r"(?:export\s+)?class\s+([A-Za-z0-9_]+)", line)
                if match_class:
                    symbols.append(SymbolNode(
                        name=match_class.group(1),
                        symbol_type=SymbolType.CLASS,
                        start_line=ln,
                        end_line=min(ln + 25, len(lines)),
                        signature=stripped
                    ))
                # Interface / Type
                match_iface = re.search(r"(?:export\s+)?interface\s+([A-Za-z0-9_]+)", line)
                if match_iface:
                    symbols.append(SymbolNode(
                        name=match_iface.group(1),
                        symbol_type=SymbolType.INTERFACE,
                        start_line=ln,
                        end_line=min(ln + 15, len(lines)),
                        signature=stripped
                    ))
                # Function declaration
                match_fn = re.search(r"(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(", line)
                if match_fn:
                    symbols.append(SymbolNode(
                        name=match_fn.group(1),
                        symbol_type=SymbolType.FUNCTION,
                        start_line=ln,
                        end_line=min(ln + 20, len(lines)),
                        signature=stripped
                    ))
                # Const arrow function
                match_arrow = re.search(r"(?:export\s+)?const\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z0-9_]+)\s*=>", line)
                if match_arrow:
                    symbols.append(SymbolNode(
                        name=match_arrow.group(1),
                        symbol_type=SymbolType.FUNCTION,
                        start_line=ln,
                        end_line=min(ln + 20, len(lines)),
                        signature=stripped
                    ))

        # Generic parsing for Go, Rust, Java, C++
        else:
            for i, line in enumerate(lines):
                ln = i + 1
                stripped = line.strip()
                match_fn = re.search(r"(?:func|fn|pub fn|public void|public static|def)\s+([A-Za-z0-9_]+)\s*\(", line)
                if match_fn:
                    symbols.append(SymbolNode(
                        name=match_fn.group(1),
                        symbol_type=SymbolType.FUNCTION,
                        start_line=ln,
                        end_line=min(ln + 20, len(lines)),
                        signature=stripped
                    ))

        return symbols, imports, exports
