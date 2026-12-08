#!/usr/bin/env python3

"""Ingest Tibia Knowledge chunks into Supabase via the n8n ingestion webhook."""

from __future__ import annotations

import argparse
import json
import re
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any


DEFAULT_WEBHOOK_URL = (
    "https://n8n.incluc0de.com.br/webhook/gptibia-knowledge-ingest-7d8f4a21"
)


def clean_text(text: str) -> str:
    text = text.replace("\u00ad", "")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def chunk_text(text: str, size: int = 1200, overlap: int = 180) -> list[str]:
    if not text:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        chunks.append(text[start:end])
        if end == len(text):
            break
        start = end - overlap
    return chunks


def build_chunks(
    documents: list[dict[str, Any]],
    skip_keys: set[tuple[str, int]],
    chunk_size: int = 1200,
    overlap: int = 180,
) -> list[dict[str, Any]]:
    prepared: list[dict[str, Any]] = []
    for doc in documents:
        doc_id = str(doc.get("id", "")).strip()
        text = clean_text(str(doc.get("text", "")))
        if not doc_id or not text:
            continue
        pieces = chunk_text(text, size=chunk_size, overlap=overlap)
        base_meta = doc.get("metadata") or {}
        for idx, piece in enumerate(pieces, start=1):
            if (doc_id, idx) in skip_keys:
                continue
            prepared.append(
                {
                    "text": piece,
                    "metadata": {
                        **base_meta,
                        "document_id": doc_id,
                        "chunk": idx,
                        "chunk_count": len(pieces),
                    },
                }
            )
    return prepared


def post_batch(
    webhook_url: str,
    chunks: list[dict[str, Any]],
    timeout: int = 120,
    max_retries: int = 3,
) -> tuple[int, str]:
    payload = json.dumps({"chunks": chunks}, ensure_ascii=False).encode("utf-8")
    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(
            webhook_url,
            data=payload,
            method="POST",
            headers={
                "Content-Type": "application/json; charset=utf-8",
                "Accept": "application/json",
                "User-Agent": "GPTibia-Ingestor/1.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode("utf-8", errors="replace")
                return resp.status, body
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")
            if attempt == max_retries or exc.code < 500:
                raise RuntimeError(f"HTTP {exc.code}: {err_body[:400]}") from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt == max_retries:
                raise RuntimeError(f"Request failed: {exc}") from exc
        time.sleep(2.0 * attempt)
    raise RuntimeError("Unreachable")


def load_skip_keys(path: Path | None) -> set[tuple[str, int]]:
    if path is None or not path.is_file():
        return set()
    data = json.loads(path.read_text(encoding="utf-8"))
    keys: set[tuple[str, int]] = set()
    for row in data:
        doc_id = str(row.get("document_id", "")).strip()
        chunk_num = int(row.get("chunk", 1))
        if doc_id:
            keys.add((doc_id, chunk_num))
    return keys


def parse_args() -> argparse.Namespace:
    project_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--knowledge",
        type=Path,
        default=project_root / "data" / "rag_knowledge.json",
    )
    parser.add_argument("--webhook-url", default=DEFAULT_WEBHOOK_URL)
    parser.add_argument("--batch-size", type=int, default=40)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--skip-file", type=Path, default=None)
    parser.add_argument("--sleep", type=float, default=0.3)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    payload = json.loads(args.knowledge.read_text(encoding="utf-8"))
    documents = payload.get("documents", [])
    skip_keys = load_skip_keys(args.skip_file)
    chunks = build_chunks(documents, skip_keys)
    if args.limit > 0:
        chunks = chunks[: args.limit]

    total = len(chunks)
    print(f"Prepared {total} chunks to ingest (skipped {len(skip_keys)} existing keys).")
    if total == 0:
        return 0

    sent = 0
    for start in range(0, total, args.batch_size):
        batch = chunks[start : start + args.batch_size]
        status, _ = post_batch(args.webhook_url, batch)
        sent += len(batch)
        print(f"[{sent}/{total}] HTTP {status} (batch of {len(batch)})")
        if sent < total and args.sleep > 0:
            time.sleep(args.sleep)

    print(f"Completed ingestion of {sent} chunks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
