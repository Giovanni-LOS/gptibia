from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]


def _load_module(name: str, relative_path: str):
    path = REPO_ROOT / relative_path
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


INGEST = _load_module("ingest_supabase_knowledge", "scripts/ingest_supabase_knowledge.py")
CONFIG = _load_module("configure_n8n_http_workflow", "scripts/configure_n8n_http_workflow.py")


class IngestAndWorkflowsTest(unittest.TestCase):
    def test_clean_and_chunk_text_splits_with_overlap(self) -> None:
        raw = "Linha 1\u00ad   \n\n\n\nLinha 2 " + ("x" * 1500)
        cleaned = INGEST.clean_text(raw)
        self.assertNotIn("\u00ad", cleaned)
        self.assertNotIn("\n\n\n", cleaned)

        chunks = INGEST.chunk_text(cleaned, size=1200, overlap=180)
        self.assertEqual(len(chunks), 2)
        self.assertEqual(len(chunks[0]), 1200)
        self.assertEqual(chunks[0][-180:], chunks[1][:180])

    def test_build_chunks_skips_already_ingested_keys(self) -> None:
        docs = [
            {
                "id": "quest:1",
                "text": "Quest Um",
                "metadata": {"source": "tibiawiki-sql", "entity_type": "quest"},
            },
            {
                "id": "creature:2",
                "text": "Criatura Dois",
                "metadata": {"source": "tibiawiki-sql", "entity_type": "creature"},
            },
        ]
        skip_keys = {("quest:1", 1)}
        prepared = INGEST.build_chunks(docs, skip_keys)
        self.assertEqual(len(prepared), 1)
        self.assertEqual(prepared[0]["metadata"]["document_id"], "creature:2")
        self.assertEqual(prepared[0]["metadata"]["chunk"], 1)
        self.assertEqual(prepared[0]["metadata"]["chunk_count"], 1)

    def test_unified_workflow_structure_and_no_hardcoded_secrets(self) -> None:
        raw_text = (REPO_ROOT / "workflows" / "gptibia_unified_workflow.json").read_text(encoding="utf-8")
        workflow = json.loads(raw_text)

        nodes = {node["name"]: node for node in workflow["nodes"]}
        self.assertEqual(len(nodes), 22)
        self.assertIn("Telegram Trigger", nodes)
        self.assertIn("Webhook - Chat GPTibia", nodes)
        self.assertIn("Contexto Unificado", nodes)
        self.assertIn("Rotear Canal", nodes)
        self.assertIn("Telegram - Send Message", nodes)
        self.assertIn("Responder HTTP 200", nodes)
        self.assertIn("Responder Erro 400", nodes)
        self.assertIn("Tibia Knowledge - RAG", nodes)
        self.assertEqual(
            nodes["Tibia Knowledge - RAG"]["type"],
            "@n8n/n8n-nodes-langchain.vectorStoreSupabase",
        )

        # Verify all connections reference real nodes
        for source, branches in workflow["connections"].items():
            self.assertIn(source, nodes)
            for group in branches.values():
                for targets in group:
                    for edge in targets:
                        self.assertIn(edge["node"], nodes)

        # Verify both triggers converge into Contexto Unificado
        self.assertEqual(
            workflow["connections"]["Normalizar Telegram"]["main"][0][0]["node"],
            "Contexto Unificado",
        )
        self.assertEqual(
            workflow["connections"]["Normalizar Webhook"]["main"][0][0]["node"],
            "Contexto Unificado",
        )

        # Template must use placeholders rather than embedded tokens
        self.assertIn("__TIBIAWIKI_API_TOKEN__", raw_text)
        self.assertNotIn("Bearer 19f19", raw_text)

        # HTTP SQL fallback must target PostgreSQL schema rather than SQLite
        sql_desc = nodes["TibiaWiki - HTTP SQL"]["parameters"]["description"]
        self.assertIn("PostgreSQL", sql_desc)
        self.assertIn("tibiawiki", sql_desc)
        self.assertNotIn("base SQLite", sql_desc)

        # Webhook normalizer must enforce string messages and size caps
        webhook_norm_code = nodes["Normalizar Webhook"]["parameters"]["jsCode"]
        self.assertIn("typeof rawMsg === 'string'", webhook_norm_code)
        self.assertIn("4000", webhook_norm_code)

    def test_configure_script_injects_urls_and_token_into_unified_template(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            token_file = tmp_dir / "token"
            token_file.write_text("a" * 64 + "\n", encoding="utf-8")
            output_file = tmp_dir / "configured.json"

            old_argv = sys.argv
            try:
                sys.argv = [
                    "configure_n8n_http_workflow.py",
                    "--api-url",
                    "https://example.supabase.co/functions/v1/tibiawiki-api",
                    "--token-file",
                    str(token_file),
                    "--template",
                    str(REPO_ROOT / "workflows" / "gptibia_unified_workflow.json"),
                    "--output",
                    str(output_file),
                ]
                rc = CONFIG.main()
            finally:
                sys.argv = old_argv

            self.assertEqual(rc, 0)
            rendered = output_file.read_text(encoding="utf-8")
            self.assertNotIn("__TIBIAWIKI_", rendered)
            self.assertIn("https://example.supabase.co/functions/v1/tibiawiki-api/v1/quest", rendered)
            self.assertIn("a" * 64, rendered)


if __name__ == "__main__":
    unittest.main()
