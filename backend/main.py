from contextlib import asynccontextmanager
import csv
import os
import pickle
import random
import threading
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import AliasChoices, BaseModel, Field
import numpy as np

try:
    from decision_engine import (
        ACTIONS,
        LinUCB,
        build_context_vector,
        calculate_dynamic_duration,
        load_linucb_model,
    )
    from rag_engine import decompose_study_session
except ImportError:
    from backend.decision_engine import (
        ACTIONS,
        LinUCB,
        build_context_vector,
        calculate_dynamic_duration,
        load_linucb_model,
    )
    from backend.rag_engine import decompose_study_session

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.getenv("LINUCB_MODEL_PATH", "").strip() or os.path.join(
    BASE_DIR, "linucb_model.pkl"
)
MUSIC_POOL_PATH = os.path.join(BASE_DIR, "clean_music_pool.csv")

_model_lock = threading.Lock()


def _build_cors_origins() -> list[str]:
    """Combine local Vite dev origins with comma-separated production origins."""
    base = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    raw_extras = ",".join(
        part
        for part in (
            os.getenv("FRONTEND_URL", ""),
            os.getenv("CORS_ORIGINS", ""),
        )
        if part
    )
    for item in raw_extras.split(","):
        cleaned = item.strip().rstrip("/")
        if cleaned and cleaned not in base:
            base.append(cleaned)
    return base


def _load_music_pool(csv_path: str) -> dict[str, list[str]]:
    pool: dict[str, list[str]] = {}
    with open(csv_path, mode="r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            category = str(row.get("audio_category", "")).strip()
            uri = str(row.get("uri", "")).strip()
            if category and uri:
                pool.setdefault(category, []).append(uri)
    return pool


def _ensure_resources_loaded(target_app: FastAPI) -> tuple[LinUCB, dict[str, list[str]]]:
    if getattr(target_app.state, "model", None) is None:
        target_app.state.model = load_linucb_model(MODEL_PATH)
    if getattr(target_app.state, "music_pool", None) is None:
        target_app.state.music_pool = _load_music_pool(MUSIC_POOL_PATH)
    return target_app.state.model, target_app.state.music_pool


def _build_hydration_tip(
    has_caffeine: bool,
    fatigue: float,
    stress: float,
    minutes: int,
) -> str:
    if has_caffeine:
        return (
            "Drink a full glass of water alongside your caffeine to stay hydrated "
            "and avoid a mid-session energy crash."
        )
    if stress >= 0.7:
        return (
            "Take a slow sip of cool water or warm herbal tea before starting to "
            "help lower tension and steady your focus."
        )
    if fatigue >= 0.65:
        return (
            "Rehydrate with ~250 ml of water right now—even mild dehydration "
            "amplifies mental fatigue."
        )
    if minutes >= 40:
        return (
            f"Keep a water bottle within reach for this {minutes}-minute deep "
            "session so you don't break flow."
        )
    return "Take a few sips of water before starting and stretch briefly when the timer ends."


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = load_linucb_model(MODEL_PATH)
    app.state.music_pool = _load_music_pool(MUSIC_POOL_PATH)
    yield


app = FastAPI(
    title="Kopintar Backend API",
    description="FastAPI backend for Kopintar with CORS configured for Vite frontend",
    version="0.2.0",
    lifespan=lifespan,
)

# Configure CORS
origins = _build_cors_origins()
origin_regex = os.getenv("CORS_ORIGIN_REGEX", "").strip() or None

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HealthResponse(BaseModel):
    status: str
    message: str


class SessionRecommendRequest(BaseModel):
    task_title: str = Field(..., min_length=1)
    task_category: str = Field(..., min_length=1)
    energy_level: float = Field(..., ge=0.0, le=1.0)
    stress_level: float = Field(..., ge=0.0, le=1.0)
    has_caffeine: bool = Field(
        default=False,
        validation_alias=AliasChoices("has_caffeine", "has_caffiene"),
    )
    caffeine_mg: float | None = Field(default=None, ge=0.0, le=300.0)


class SessionRecommendResponse(BaseModel):
    recommended_minutes: int
    audio_strategy: str
    spotify_tracks: list[str]
    hydration_tip: str
    arm_index: int
    ucb_score: float
    all_ucb_scores: dict[str, float]
    context_vector: list[float]


class SessionFeedbackRequest(BaseModel):
    context_vector: list[float] = Field(..., min_length=7, max_length=7)
    arm_index: int = Field(..., ge=0, lt=len(ACTIONS))
    reward: float = Field(..., ge=0.0, le=1.0)


class SessionFeedbackResponse(BaseModel):
    status: str
    previous_ucb: float | None = None
    updated_ucb: float | None = None
    all_ucb_scores: dict[str, float] | None = None


class MicroStep(BaseModel):
    step_number: int
    title: str
    duration_minutes: int
    summary: str


class QuizQuestion(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    explanation: str


class SessionDecomposeResponse(BaseModel):
    micro_steps: list[MicroStep]
    quiz: list[QuizQuestion]
    source: str = "fallback"


@app.get("/", tags=["Root"])
def read_root():
    return {
        "message": "Welcome to Kopintar API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    return HealthResponse(
        status="ok",
        message="Backend service is operational and healthy.",
    )


@app.post(
    "/api/session/recommend",
    response_model=SessionRecommendResponse,
    tags=["Session"],
)
def recommend_session(payload: SessionRecommendRequest):
    model, music_pool = _ensure_resources_loaded(app)

    # Convert energy_level (1=energetic, 0=exhausted) into fatigue (0=rested, 1=exhausted)
    fatigue_level = float(np.clip(1.0 - payload.energy_level, 0.0, 1.0))
    resolved_caffeine_mg = (
        float(payload.caffeine_mg)
        if payload.caffeine_mg is not None
        else (80.0 if payload.has_caffeine else 0.0)
    )
    resolved_has_caffeine = bool(payload.has_caffeine or resolved_caffeine_mg > 0.0)

    context = build_context_vector(
        task_category=payload.task_category,
        fatigue=fatigue_level,
        stress=payload.stress_level,
        has_caffeine=resolved_has_caffeine,
    )

    with _model_lock:
        arm_index, ucb_score, all_ucb_scores = model.select_arm_with_score(
            context, explore=False
        )

    audio_strategy = ACTIONS[arm_index]
    recommended_minutes = calculate_dynamic_duration(
        task_category=payload.task_category,
        fatigue=fatigue_level,
        stress=payload.stress_level,
        has_caffeine=resolved_has_caffeine,
        caffeine_mg=resolved_caffeine_mg,
    )

    if audio_strategy == "silence_mode":
        spotify_tracks = []
    else:
        matching_uris = music_pool.get(audio_strategy, [])
        spotify_tracks = (
            random.sample(matching_uris, k=min(3, len(matching_uris)))
            if matching_uris
            else []
        )

    hydration_tip = _build_hydration_tip(
        has_caffeine=resolved_has_caffeine,
        fatigue=fatigue_level,
        stress=payload.stress_level,
        minutes=recommended_minutes,
    )

    return SessionRecommendResponse(
        recommended_minutes=recommended_minutes,
        audio_strategy=audio_strategy,
        spotify_tracks=spotify_tracks,
        hydration_tip=hydration_tip,
        arm_index=arm_index,
        ucb_score=ucb_score,
        all_ucb_scores=all_ucb_scores,
        context_vector=context.tolist(),
    )


@app.post(
    "/api/session/feedback",
    response_model=SessionFeedbackResponse,
    tags=["Session"],
)
def submit_session_feedback(payload: SessionFeedbackRequest):
    model, _ = _ensure_resources_loaded(app)

    if len(payload.context_vector) != model.n_features:
        raise HTTPException(
            status_code=422,
            detail=f"Expected context_vector of length {model.n_features}.",
        )

    context = np.asarray(payload.context_vector, dtype=float)
    with _model_lock:
        previous_ucb = model.score_arm(payload.arm_index, context)
        model.update(payload.arm_index, context, payload.reward)
        updated_ucb = model.score_arm(payload.arm_index, context)
        all_ucb_scores = model.score_all_arms(context)
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(model, f)

    return SessionFeedbackResponse(
        status="updated",
        previous_ucb=previous_ucb,
        updated_ucb=updated_ucb,
        all_ucb_scores=all_ucb_scores,
    )


@app.post(
    "/api/session/decompose",
    response_model=SessionDecomposeResponse,
    tags=["Session"],
)
async def decompose_session(
    recommended_minutes: int = Form(..., ge=1, le=180),
    task_title: str = Form(..., min_length=1),
    task_category: str = Form(default="reading"),
    raw_text: str | None = Form(default=None),
    quiz_count: int | None = Form(default=None, ge=1, le=10),
    file: UploadFile | None = File(default=None),
):
    pdf_bytes = await file.read() if file is not None else None
    result = decompose_study_session(
        recommended_minutes=recommended_minutes,
        task_title=task_title,
        raw_text=raw_text,
        pdf_bytes=pdf_bytes,
        task_category=task_category,
        quiz_count=quiz_count,
    )
    return SessionDecomposeResponse(**result)


class MusicPoolResponse(BaseModel):
    strategy: str
    total: int
    offset: int
    uris: list[str]


@app.get("/api/music/pool", response_model=MusicPoolResponse, tags=["Session"])
def get_music_pool(
    strategy: str = Query(..., description="Audio arm, e.g. moderate_lofi"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=50),
):
    """Page through the curated pool so the UI can offer a browsable menu.

    `/api/session/recommend` only returns 3 random picks; this exposes the rest
    of the arm's catalogue so a listener can choose tracks themselves.
    """
    _, music_pool = _ensure_resources_loaded(app)
    if strategy not in music_pool:
        raise HTTPException(
            status_code=404, detail=f"Unknown audio strategy '{strategy}'."
        )

    uris = music_pool[strategy]
    return MusicPoolResponse(
        strategy=strategy,
        total=len(uris),
        offset=offset,
        uris=uris[offset : offset + limit],
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
        reload=False,
    )
