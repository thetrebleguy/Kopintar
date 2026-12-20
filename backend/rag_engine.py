import io
import json
import os
import re
import uuid
from typing import Any

import chromadb
from dotenv import load_dotenv
from groq import (
    APIConnectionError,
    APITimeoutError,
    Groq,
    InternalServerError,
    NotFoundError,
    RateLimitError,
)
from pypdf import PdfReader

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))
load_dotenv()

FALLBACK_GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "allam-2-7b",
]
CHUNK_SIZE = 800
CHUNK_OVERLAP = 120
TOP_K_CHUNKS = 5


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """Extract plain text from uploaded PDF bytes using pypdf."""
    if not pdf_bytes:
        return ""
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        pages: list[str] = []
        for page in reader.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                pages.append(page_text.strip())
        return "\n\n".join(pages)
    except Exception:
        return ""


def chunk_text(
    text: str,
    chunk_size: int = CHUNK_SIZE,
    overlap: int = CHUNK_OVERLAP,
) -> list[str]:
    """Split text into overlapping chunks (~800 chars, 120 overlap)."""
    cleaned = re.sub(r"\s+", " ", text).strip()
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    step = max(1, chunk_size - overlap)
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + chunk_size)
        chunk = cleaned[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(cleaned):
            break
        start += step
    return chunks


def retrieve_top_chunks(
    chunks: list[str],
    query: str,
    top_k: int = TOP_K_CHUNKS,
) -> list[str]:
    """
    Index chunks in an ephemeral in-memory ChromaDB collection, query the top
    relevant chunks for `query`, and delete the collection in a finally block.
    """
    if not chunks:
        return []

    client = chromadb.Client()
    collection_name = f"kopintar_rag_{uuid.uuid4().hex}"
    collection = None

    try:
        collection = client.create_collection(name=collection_name)
        ids = [f"chunk_{i}" for i in range(len(chunks))]
        collection.add(ids=ids, documents=chunks)

        n_results = min(top_k, len(chunks))
        result = collection.query(query_texts=[query], n_results=n_results)
        docs = result.get("documents") or []
        if docs and isinstance(docs[0], list):
            return [doc for doc in docs[0] if isinstance(doc, str) and doc.strip()]
        return chunks[:n_results]
    except Exception:
        return chunks[: min(top_k, len(chunks))]
    finally:
        if collection is not None:
            try:
                client.delete_collection(name=collection_name)
            except Exception:
                pass


def _split_minutes_evenly(total_minutes: int, count: int) -> list[int]:
    """Split `total_minutes` into `count` positive integers summing to total."""
    safe_total = max(count, int(total_minutes))
    base, rem = divmod(safe_total, count)
    return [base + (1 if idx < rem else 0) for idx in range(count)]


def _reconcile_micro_steps(
    raw_steps: Any,
    recommended_minutes: int,
    task_title: str,
    task_category: str = "reading",
) -> list[dict[str, Any]]:
    """
    Normalize LLM micro_steps into 2-4 steps whose duration_minutes sum
    strictly to `recommended_minutes`.
    """
    target_total = max(2, int(recommended_minutes))
    parsed: list[dict[str, Any]] = []

    if isinstance(raw_steps, list):
        for item in raw_steps[:4]:
            if not isinstance(item, dict):
                continue
            title = str(item.get("title", "")).strip()
            summary = str(item.get("summary", "")).strip()
            if not title:
                continue
            try:
                dur = int(round(float(item.get("duration_minutes", 5))))
            except (TypeError, ValueError):
                dur = 5
            parsed.append(
                {
                    "title": title,
                    "duration_minutes": max(1, dur),
                    "summary": summary or f"Work steadily on {title.lower()}.",
                }
            )

    if len(parsed) < 2:
        return _fallback_response(
            target_total,
            task_title,
            task_category=task_category,
        )["micro_steps"]

    current_sum = sum(step["duration_minutes"] for step in parsed)
    if current_sum != target_total:
        if current_sum <= 0:
            durations = _split_minutes_evenly(target_total, len(parsed))
            for step, d in zip(parsed, durations):
                step["duration_minutes"] = d
        else:
            scaled = [
                max(1, int(round(step["duration_minutes"] * target_total / current_sum)))
                for step in parsed
            ]
            diff = target_total - sum(scaled)
            idx = 0
            guard = 0
            while diff != 0 and guard < 200:
                pos = idx % len(scaled)
                if diff > 0:
                    scaled[pos] += 1
                    diff -= 1
                elif scaled[pos] > 1:
                    scaled[pos] -= 1
                    diff += 1
                idx += 1
                guard += 1

            for step, d in zip(parsed, scaled):
                step["duration_minutes"] = d

    return [
        {
            "step_number": idx + 1,
            "title": step["title"],
            "duration_minutes": int(step["duration_minutes"]),
            "summary": step["summary"],
        }
        for idx, step in enumerate(parsed)
    ]


def _normalize_quiz(
    raw_quiz: Any,
    fallback_quiz: list[dict[str, Any]],
    quiz_count: int | None = None,
) -> list[dict[str, Any]]:
    """Validate and preserve all valid 4-option MCQs returned by the model."""
    normalized: list[dict[str, Any]] = []
    if isinstance(raw_quiz, list):
        for item in raw_quiz:
            if not isinstance(item, dict):
                continue
            question = str(item.get("question", "")).strip()
            raw_options = item.get("options")
            explanation = str(item.get("explanation", "")).strip()
            if not question or not isinstance(raw_options, list):
                continue
            options = [str(opt).strip() for opt in raw_options[:4] if str(opt).strip()]
            if len(options) != 4:
                continue
            try:
                correct_index = int(item.get("correct_index", 0))
            except (TypeError, ValueError):
                correct_index = 0
            if not (0 <= correct_index <= 3):
                correct_index = 0
            normalized.append(
                {
                    "question": question,
                    "options": options,
                    "correct_index": correct_index,
                    "explanation": explanation or "Review the key concept in your study notes.",
                }
            )

    if not normalized:
        if quiz_count is not None:
            return fallback_quiz[:quiz_count]
        return list(fallback_quiz)

    if quiz_count is not None and len(normalized) > quiz_count:
        return normalized[:quiz_count]

    return normalized


def _fallback_response(
    recommended_minutes: int,
    task_title: str,
    context_chunks: list[str] | None = None,
    task_category: str = "reading",
) -> dict[str, Any]:
    """Deterministic fallback response when GROQ_API_KEY is missing or API fails."""
    safe_minutes = max(3, int(recommended_minutes))
    durations = _split_minutes_evenly(safe_minutes, 3)

    clean_title = task_title.strip() or "your study topic"
    normalized_cat = task_category.strip().lower()
    has_context = bool(context_chunks)
    snippet = ""
    if context_chunks:
        snippet = re.sub(r"\s+", " ", context_chunks[0]).strip()[:110]

    is_open_ended = not has_context and normalized_cat in ("creative", "administrative")

    if is_open_ended:
        micro_steps = [
            {
                "step_number": 1,
                "title": f"Define scope & deliverable for {clean_title}",
                "duration_minutes": durations[0],
                "summary": "Write down the target outcome, audience, and what 'done' looks like today.",
            },
            {
                "step_number": 2,
                "title": f"Core execution sprint on {clean_title}",
                "duration_minutes": durations[1],
                "summary": "Produce the main draft or clear priority items without perfectionism.",
            },
            {
                "step_number": 3,
                "title": "Scope validation & next-step checklist",
                "duration_minutes": durations[2],
                "summary": "Verify your output matches the goal and log the very next action item.",
            },
        ]
        quiz = [
            {
                "question": f'Which check best validates your idea & scope after working on "{clean_title}"?',
                "options": [
                    "Confirming the output directly solves the core goal without scope creep",
                    "Adding unrelated extra features before finishing the main deliverable",
                    "Skipping review and assuming everything aligns",
                    "Deleting your outline before checking progress",
                ],
                "correct_index": 0,
                "explanation": "Checking alignment with the core goal prevents drift and confirms meaningful progress.",
            },
            {
                "question": f'What makes a checklist for "{clean_title}" ready for your next session?',
                "options": [
                    "Vague reminders like 'work more later'",
                    "Concrete next actions with clear owners or deliverables",
                    "Only listing completed steps with no forward plan",
                    "Leaving open blockers undocumented",
                ],
                "correct_index": 1,
                "explanation": "Specific, actionable next steps eliminate startup friction when you return.",
            },
            {
                "question": "When reflecting on this session, what is the strongest signal of real progress?",
                "options": [
                    "Time spent staring at a blank page",
                    "A tangible draft, decision, or organized priority list you can build on",
                    "Opening more browser tabs for later",
                    "Changing the goal mid-way without noting why",
                ],
                "correct_index": 1,
                "explanation": "Tangible outputs and clear decisions move creative and administrative work forward.",
            },
        ]
    else:
        micro_steps = [
            {
                "step_number": 1,
                "title": f"Preview scope & key terms for {clean_title}",
                "duration_minutes": durations[0],
                "summary": (
                    f'Skim the uploaded material (starting around "{snippet}...") and list core questions.'
                    if has_context and snippet
                    else f"Identify the main headings, definitions, and target outcome for {clean_title}."
                ),
            },
            {
                "step_number": 2,
                "title": f"Deep focus block on {clean_title}",
                "duration_minutes": durations[1],
                "summary": "Work through core concepts or practice problems without checking solutions first.",
            },
            {
                "step_number": 3,
                "title": "Active recall & summary check",
                "duration_minutes": durations[2],
                "summary": "Close notes, write a 2-sentence summary from memory, and flag gaps to revisit.",
            },
        ]
        quiz = [
            {
                "question": f'Which study approach best reinforces retention after reviewing "{clean_title}"?',
                "options": [
                    "Re-reading the same paragraph passively three times",
                    "Closing notes and recalling key concepts in your own words",
                    "Skipping straight to unrelated chapters",
                    "Copying definitions verbatim without testing yourself",
                ],
                "correct_index": 1,
                "explanation": "Active recall forces memory retrieval, which strengthens understanding far better than passive re-reading.",
            },
            {
                "question": f'Before diving deep into "{clean_title}", why start with a brief preview step?',
                "options": [
                    "To build a mental map of key terms and goals before detailed work",
                    "To avoid taking any notes during the session",
                    "To replace solving practice problems completely",
                    "To extend the study timer indefinitely",
                ],
                "correct_index": 0,
                "explanation": "Previewing structure and objectives reduces cognitive friction when tackling dense material.",
            },
            {
                "question": "If you get stuck on a concept mid-session, what is the most productive next step?",
                "options": [
                    "Abandon the entire session immediately",
                    "Note the specific gap in Quick Notes and test a concrete example",
                    "Turn up distracting notifications",
                    "Memorize only the page number",
                ],
                "correct_index": 1,
                "explanation": "Isolating the exact point of confusion and testing an example turns passive stuck time into targeted inquiry.",
            },
        ]

    return {
        "micro_steps": micro_steps,
        "quiz": quiz,
        "source": "fallback",
    }


def _should_try_next_model(err: Exception) -> bool:
    """Return True if the Groq exception warrants trying the next fallback model."""
    if isinstance(
        err,
        (NotFoundError, RateLimitError, APITimeoutError, APIConnectionError, InternalServerError),
    ):
        return True
    status_code = getattr(err, "status_code", None)
    if status_code in (404, 429, 500, 502, 503):
        return True
    err_msg = str(err).lower()
    return any(
        token in err_msg
        for token in (
            "model_not_found",
            "does not exist",
            "rate_limit",
            "rate limit",
            "too many requests",
            "decommissioned",
        )
    )


def decompose_study_session(
    recommended_minutes: int,
    task_title: str,
    raw_text: str | None = None,
    pdf_bytes: bytes | None = None,
    task_category: str = "reading",
    quiz_count: int | None = None,
) -> dict[str, Any]:
    """
    Extract text from PDF/raw_text, retrieve top-5 chunks via ephemeral ChromaDB,
    and generate structured micro_steps + active-recall quiz via Groq.
    """
    safe_minutes = max(3, int(recommended_minutes))
    clean_title = task_title.strip() or "Study Session"
    normalized_cat = task_category.strip().lower() or "reading"
    safe_quiz_count = max(1, min(10, int(quiz_count))) if quiz_count is not None else None

    has_pdf = bool(pdf_bytes)
    pdf_text = extract_text_from_pdf(pdf_bytes) if pdf_bytes else ""
    combined_parts = [part.strip() for part in (pdf_text, raw_text or "") if part and part.strip()]
    combined_text = "\n\n".join(combined_parts)

    chunks = chunk_text(combined_text, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP)
    top_chunks = retrieve_top_chunks(chunks, query=clean_title, top_k=TOP_K_CHUNKS)

    fallback = _fallback_response(
        safe_minutes,
        clean_title,
        top_chunks,
        task_category=normalized_cat,
    )
    if safe_quiz_count is not None:
        fallback["quiz"] = fallback["quiz"][:safe_quiz_count]

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return fallback

    is_reflection_mode = (not has_pdf and not top_chunks) and normalized_cat in (
        "creative",
        "administrative",
    )

    total_context_chars = sum(len(c) for c in top_chunks)
    if safe_quiz_count is not None:
        quiz_count_instruction = f"exactly {safe_quiz_count}"
    elif len(top_chunks) >= 4 or total_context_chars >= 2400:
        quiz_count_instruction = "4 to 5 (scaled to the rich retrieved context)"
    elif len(top_chunks) >= 2 or total_context_chars >= 900:
        quiz_count_instruction = "3 to 4 (scaled to the retrieved context)"
    else:
        quiz_count_instruction = "3 to 5 (naturally scaled to topic scope)"

    context_block = (
        "\n\n---\n\n".join(
            f"[Chunk {idx + 1}] {chunk}" for idx, chunk in enumerate(top_chunks)
        )
        if top_chunks
        else f"No PDF or detailed notes were uploaded. Base the plan on the user's goal ({clean_title}) and task category ({normalized_cat})."
    )

    if is_reflection_mode:
        quiz_guidance = (
            "Since no PDF was uploaded and this is a creative/administrative task, "
            f"make the {quiz_count_instruction} multiple-choice questions (`quiz`) focus on REFLECTION, "
            "IDEA/SCOPE VALIDATION, and EXECUTION CHECKLIST READINESS (e.g., verifying scope boundaries, "
            "validating the core idea, and confirming next deliverable readiness) rather than textbook trivia."
        )
    elif top_chunks:
        quiz_guidance = (
            f"Generate {quiz_count_instruction} multiple-choice active-recall comprehension questions (`quiz`) "
            "strictly grounded in the retrieved context chunks."
        )
    else:
        quiz_guidance = (
            f"Generate {quiz_count_instruction} multiple-choice practical active-recall and scope-validation "
            f"questions (`quiz`) tailored to {normalized_cat} work on '{clean_title}'."
        )

    step_guidance = (
        "\n- If task_title is very short or generic (e.g. 'Test', 'Study', 'Work', 'Tugas') "
        "with no PDF or notes context, do NOT invent overly formal project-management steps "
        "(such as 'Define test scope' or 'Validate criteria and resources'). Instead, return "
        "lightweight, honest setup/focus milestones (e.g. write down the exact goal in Quick "
        "Notes, open the main reference material, do one focused sprint, and review)."
        if (not has_pdf and not top_chunks)
        else ""
    )

    system_prompt = (
        "You are Kopintar's cozy, structured study and focus coach. "
        "Return ONLY valid JSON matching the exact schema requested. "
        "Make micro_steps concrete and actionable for the task category, and ensure their "
        "duration_minutes are positive integers that sum up EXACTLY to recommended_minutes."
    )

    user_prompt = (
        f"Study Goal (task_title): {clean_title}\n"
        f"Task Category (task_category): {normalized_cat}\n"
        f"Total Recommended Minutes (recommended_minutes): {safe_minutes}\n\n"
        f"Retrieved Context:\n{context_block}\n\n"
        f"Quiz Focus:\n{quiz_guidance}\n\n"
        "Return strict JSON with this exact structure:\n"
        "{\n"
        '  "micro_steps": [\n'
        "    {\n"
        '      "step_number": 1,\n'
        '      "title": "Short actionable title",\n'
        '      "duration_minutes": 10,\n'
        '      "summary": "1-2 sentence concrete instruction"\n'
        "    }\n"
        "  ],\n"
        '  "quiz": [\n'
        "    {\n"
        '      "question": "Question text",\n'
        '      "options": ["Option A", "Option B", "Option C", "Option D"],\n'
        '      "correct_index": 0,\n'
        '      "explanation": "Brief explanation citing why this answer is best"\n'
        "    }\n"
        "  ]\n"
        "}\n\n"
        "Constraints:\n"
        f"- micro_steps must contain between 2 and 4 steps, and the sum of duration_minutes MUST equal {safe_minutes}.\n"
        f"- quiz should contain {quiz_count_instruction} multiple-choice questions, each with 4 options and correct_index in 0..3."
        f"{step_guidance}"
    )

    try:
        client = Groq(api_key=api_key)
        env_model = os.getenv("GROQ_MODEL", "").strip()
        candidate_models = (
            [env_model] + [m for m in FALLBACK_GROQ_MODELS if m != env_model]
            if env_model
            else FALLBACK_GROQ_MODELS
        )

        content = None
        last_error: Exception | None = None
        for model_name in candidate_models:
            try:
                completion = client.chat.completions.create(
                    model=model_name,
                    temperature=0.3,
                    response_format={"type": "json_object"},
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                )
                content = completion.choices[0].message.content or "{}"
                break
            except Exception as err:
                last_error = err
                if _should_try_next_model(err):
                    continue
                raise

        if content is None:
            raise last_error or RuntimeError("No available Groq model succeeded.")

        parsed = json.loads(content)

        micro_steps = _reconcile_micro_steps(
            parsed.get("micro_steps"),
            recommended_minutes=safe_minutes,
            task_title=clean_title,
            task_category=normalized_cat,
        )
        quiz = _normalize_quiz(
            parsed.get("quiz"),
            fallback_quiz=fallback["quiz"],
            quiz_count=safe_quiz_count,
        )

        return {
            "micro_steps": micro_steps,
            "quiz": quiz,
            "source": "groq",
        }
    except Exception:
        return fallback
