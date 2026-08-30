import os
import re
import networkx as nx
from typing import List, Dict, Any
from app.schemas.models import ParsedFile, GraphNode, GraphEdge, DependencyGraph

class DependencyAnalyzer:
    @staticmethod
    def build_graph(project_id: str, parsed_files: List[ParsedFile]) -> DependencyGraph:
        g = nx.DiGraph()
        file_map: Dict[str, ParsedFile] = {pf.file_path: pf for pf in parsed_files}

        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []

        # Add all project files as nodes
        for pf in parsed_files:
            g.add_node(pf.file_path, type="file", language=pf.language, lines=pf.total_lines, symbols=len(pf.symbols))

        # Add edges based on imports
        for pf in parsed_files:
            source_path = pf.file_path
            source_dir = os.path.dirname(source_path)

            for imp in pf.imports:
                target_path = DependencyAnalyzer._resolve_import_target(imp, source_dir, file_map)
                if target_path:
                    g.add_edge(source_path, target_path, label="imports")
                else:
                    # External module (e.g. 'react', 'fastapi', 'express')
                    ext_module = DependencyAnalyzer._extract_module_name(imp)
                    if ext_module:
                        if not g.has_node(f"ext:{ext_module}"):
                            g.add_node(f"ext:{ext_module}", type="external", language="package", lines=0, symbols=0)
                        g.add_edge(source_path, f"ext:{ext_module}", label="uses")

        # Convert to GraphNode and GraphEdge models
        for node_id, data in g.nodes(data=True):
            in_deg = g.in_degree(node_id)
            out_deg = g.out_degree(node_id)
            node_type = data.get("type", "file")
            
            label = os.path.basename(node_id) if node_type == "file" else node_id.replace("ext:", "")
            nodes.append(GraphNode(
                id=node_id,
                label=label,
                type=node_type,
                file_path=node_id if node_type == "file" else "",
                language=data.get("language"),
                lines=data.get("lines", 0),
                symbols_count=data.get("symbols", 0),
                in_degree=in_deg,
                out_degree=out_deg
            ))

        for idx, (u, v, data) in enumerate(g.edges(data=True)):
            edges.append(GraphEdge(
                id=f"e-{idx}",
                source=u,
                target=v,
                type="import" if data.get("label") == "imports" else "external",
                label=data.get("label", "imports")
            ))

        # Calculate graph statistics & cycles
        cycles = []
        try:
            cycles = list(nx.simple_cycles(g))
        except Exception:
            pass

        stats = {
            "total_files": len(parsed_files),
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "circular_dependencies_count": len(cycles),
            "circular_cycles": cycles[:5] if cycles else [],
            "most_imported_files": sorted([n for n in nodes if n.type == "file"], key=lambda x: x.in_degree or 0, reverse=True)[:5]
        }

        return DependencyGraph(
            project_id=project_id,
            nodes=nodes,
            edges=edges,
            stats=stats
        )

    @staticmethod
    def _extract_module_name(import_stmt: str) -> str:
        # e.g. import { useState } from 'react' -> 'react'
        # e.g. from fastapi import FastAPI -> 'fastapi'
        # e.g. const express = require('express') -> 'express'
        match = re.search(r"['\"]([^'\"]+)['\"]", import_stmt)
        if match:
            return match.group(1).split("/")[0]
        match_py = re.search(r"from\s+([A-Za-z0-9_]+)", import_stmt)
        if match_py:
            return match_py.group(1)
        return ""

    @staticmethod
    def _resolve_import_target(import_stmt: str, source_dir: str, file_map: Dict[str, ParsedFile]) -> str:
        match = re.search(r"['\"]([^'\"]+)['\"]", import_stmt)
        if not match:
            # Python from .foo import bar
            match_rel = re.search(r"from\s+\.([A-Za-z0-9_.]+)", import_stmt)
            if match_rel:
                rel_parts = match_rel.group(1).split(".")
                test_path = os.path.normpath(os.path.join(source_dir, *rel_parts) + ".py").replace("\\", "/")
                if test_path in file_map:
                    return test_path
            return ""

        rel_import = match.group(1)
        if not (rel_import.startswith(".") or rel_import.startswith("/")):
            # Might be alias '@/...'
            if rel_import.startswith("@/"):
                rel_import = rel_import[2:]
                for ext in ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx", "/index.js"]:
                    candidate = f"src/{rel_import}{ext}".replace("\\", "/")
                    if candidate in file_map:
                        return candidate
            return ""

        # Relative path resolution
        resolved_base = os.path.normpath(os.path.join(source_dir, rel_import)).replace("\\", "/")

        for ext in ["", ".ts", ".tsx", ".js", ".jsx", ".py", "/index.ts", "/index.tsx", "/index.js", "/__init__.py"]:
            candidate = f"{resolved_base}{ext}".replace("\\", "/")
            if candidate in file_map:
                return candidate

        return ""
