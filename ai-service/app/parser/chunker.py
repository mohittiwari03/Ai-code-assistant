import hashlib
from typing import List
from app.schemas.models import CodeChunk, ParsedFile

class CodeChunker:
    @staticmethod
    def chunk_file(parsed_file: ParsedFile, raw_code: str, max_chunk_lines: int = 50, overlap_lines: int = 5) -> List[CodeChunk]:
        chunks: List[CodeChunk] = []
        lines = raw_code.splitlines()
        total_lines = len(lines)
        if total_lines == 0:
            return chunks

        covered_lines = set()

        # 1. First extract chunks based on AST symbols (Functions, Classes, Methods)
        for sym in parsed_file.symbols:
            start = max(1, sym.start_line)
            end = min(total_lines, sym.end_line)
            
            # If symbol is reasonably sized
            if (end - start + 1) <= max_chunk_lines:
                chunk_text = "\n".join(lines[start - 1 : end])
                chunk_id = hashlib.md5(f"{parsed_file.file_path}:{start}:{end}:{sym.name}".encode()).hexdigest()[:12]
                
                chunks.append(CodeChunk(
                    chunk_id=chunk_id,
                    file_path=parsed_file.file_path,
                    language=parsed_file.language,
                    content=chunk_text,
                    start_line=start,
                    end_line=end,
                    symbol_name=sym.name,
                    symbol_type=sym.symbol_type.value,
                    parent_scope=sym.parent_scope,
                    metadata={
                        "signature": sym.signature,
                        "file": parsed_file.file_path,
                        "lines": f"{start}-{end}"
                    }
                ))
                for l in range(start, end + 1):
                    covered_lines.add(l)
            else:
                # If symbol is very large, chunk within the symbol
                curr = start
                while curr <= end:
                    chunk_end = min(end, curr + max_chunk_lines - 1)
                    chunk_text = "\n".join(lines[curr - 1 : chunk_end])
                    chunk_id = hashlib.md5(f"{parsed_file.file_path}:{curr}:{chunk_end}:{sym.name}".encode()).hexdigest()[:12]
                    
                    chunks.append(CodeChunk(
                        chunk_id=chunk_id,
                        file_path=parsed_file.file_path,
                        language=parsed_file.language,
                        content=chunk_text,
                        start_line=curr,
                        end_line=chunk_end,
                        symbol_name=sym.name,
                        symbol_type=sym.symbol_type.value,
                        parent_scope=sym.parent_scope,
                        metadata={
                            "signature": sym.signature,
                            "file": parsed_file.file_path,
                            "lines": f"{curr}-{chunk_end}"
                        }
                    ))
                    for l in range(curr, chunk_end + 1):
                        covered_lines.add(l)
                    curr += (max_chunk_lines - overlap_lines)

        # 2. Cover remaining un-chunked lines (e.g. top-level imports, config, scripts)
        uncovered_start = None
        for i in range(1, total_lines + 1):
            if i not in covered_lines:
                if uncovered_start is None:
                    uncovered_start = i
            else:
                if uncovered_start is not None:
                    CodeChunker._add_window_chunks(parsed_file, lines, uncovered_start, i - 1, chunks, max_chunk_lines, overlap_lines)
                    uncovered_start = None

        if uncovered_start is not None:
            CodeChunker._add_window_chunks(parsed_file, lines, uncovered_start, total_lines, chunks, max_chunk_lines, overlap_lines)

        # If file had no AST symbols at all, chunk the whole file uniformly
        if len(chunks) == 0:
            CodeChunker._add_window_chunks(parsed_file, lines, 1, total_lines, chunks, max_chunk_lines, overlap_lines)

        # Sort chunks by start_line
        chunks.sort(key=lambda c: c.start_line)
        return chunks

    @staticmethod
    def _add_window_chunks(parsed_file: ParsedFile, lines: List[str], start: int, end: int, chunks: List[CodeChunk], max_lines: int, overlap: int):
        curr = start
        while curr <= end:
            chunk_end = min(end, curr + max_lines - 1)
            chunk_lines = lines[curr - 1 : chunk_end]
            chunk_text = "\n".join(chunk_lines).strip()
            
            if chunk_text:
                chunk_id = hashlib.md5(f"{parsed_file.file_path}:{curr}:{chunk_end}".encode()).hexdigest()[:12]
                chunks.append(CodeChunk(
                    chunk_id=chunk_id,
                    file_path=parsed_file.file_path,
                    language=parsed_file.language,
                    content=chunk_text,
                    start_line=curr,
                    end_line=chunk_end,
                    symbol_name="module_scope",
                    symbol_type="snippet",
                    metadata={
                        "file": parsed_file.file_path,
                        "lines": f"{curr}-{chunk_end}"
                    }
                ))
            curr += max(1, max_lines - overlap)
