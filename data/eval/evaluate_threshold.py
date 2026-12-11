"""Mide el efecto del umbral de similitud del RAG (RAG_MIN_SCORE) sobre
qué preguntas responde el agente.

El agente responde "No tengo información" sin llamar al LLM cuando
`retrieve()` no devuelve ningún fragmento por encima del umbral. Por eso
"respondida" se mide aquí como: al menos un fragmento con score >= umbral.
Se usa el embedding REAL (`rag.embed`, el mismo modelo que el servicio) y
la colección real de Qdrant.

Uso (desde services/knowledge-api, con su .env cargado):
    set -a && . ./.env && set +a
    PYTHONPATH=../../data/pipelines .venv/bin/python ../../data/eval/evaluate_threshold.py
"""

from __future__ import annotations

import json
from pathlib import Path

import rag

EVAL_DIR = Path(__file__).resolve().parent
THRESHOLDS = (0.5, 0.35)


def _load_questions() -> list[dict]:
    official = json.loads((EVAL_DIR / "test-queries.json").read_text(encoding="utf-8"))["queries"]
    extra = json.loads((EVAL_DIR / "threshold-calibration-queries.json").read_text(encoding="utf-8"))
    rows = [{"group": "official", **q} for q in official]
    rows += [{"group": "paraphrase", **q} for q in extra["paraphrases"]]
    rows += [{"group": "off_topic", **q} for q in extra["off_topic"]]
    return rows


def _score(question: str, client) -> list[tuple[float, str]]:
    points = client.query_points(
        collection_name=rag.COLLECTION_NAME,
        query=rag.embed(question),
        limit=rag.DEFAULT_K,
        with_payload=True,
    ).points
    return [(point.score, point.payload.get("source_document")) for point in points]


def main() -> None:
    client = rag._qdrant_client()
    results = []
    for row in _load_questions():
        hits = _score(row["question"], client)
        expected = row.get("expected_source_document")
        entry = {
            "id": row["id"],
            "group": row["group"],
            "question": row["question"],
            "top_score": round(hits[0][0], 4) if hits else None,
            "top_source": hits[0][1] if hits else None,
            "expected_source_document": expected,
        }
        for t in THRESHOLDS:
            kept = [source for score, source in hits if score >= t]
            entry[f"answered@{t}"] = bool(kept)
            if expected:
                entry[f"grounded@{t}"] = expected in kept
        results.append(entry)

    summary = {}
    for group in ("official", "paraphrase", "off_topic"):
        rows = [r for r in results if r["group"] == group]
        summary[group] = {"n": len(rows)}
        for t in THRESHOLDS:
            summary[group][f"answered@{t}"] = sum(r[f"answered@{t}"] for r in rows)
            if group != "off_topic":
                summary[group][f"grounded@{t}"] = sum(r[f"grounded@{t}"] for r in rows)
    in_domain = [r for r in results if r["group"] != "off_topic"]
    summary["in_domain"] = {"n": len(in_domain)}
    for t in THRESHOLDS:
        summary["in_domain"][f"answered@{t}"] = sum(r[f"answered@{t}"] for r in in_domain)
        summary["in_domain"][f"grounded@{t}"] = sum(r[f"grounded@{t}"] for r in in_domain)

    out = {"embedding_model": rag.os.environ.get("EMBEDDING_MODEL"), "thresholds": THRESHOLDS,
           "summary": summary, "results": results}
    (EVAL_DIR / "threshold_calibration.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")

    for r in results:
        flags = "  ".join(f"{t}:{'resp' if r[f'answered@{t}'] else '----'}" for t in THRESHOLDS)
        print(f"{r['group']:10} {r['id']:4} {r['top_score']:.3f} {str(r['top_source']):17} {flags}  {r['question'][:55]}")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
