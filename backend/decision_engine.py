import os
import pickle
import numpy as np

ACTIONS = [
    "deep_focus_ambient",      # Arm 0
    "moderate_lofi",           # Arm 1
    "energetic_instrumental",  # Arm 2
    "silence_mode",            # Arm 3
]

TASK_CATEGORIES = ("analytical", "reading", "creative", "administrative")

_TASK_ALIASES = {
    "analytical": "analytical",
    "coding": "analytical",
    "programming": "analytical",
    "analysis": "analytical",
    "reading": "reading",
    "studying": "reading",
    "study": "reading",
    "creative": "creative",
    "writing": "creative",
    "design": "creative",
    "administrative": "administrative",
    "admin": "administrative",
    "organizing": "administrative",
}

_TASK_BASE_MINUTES = {
    "analytical": 42.0,
    "creative": 38.0,
    "reading": 35.0,
    "administrative": 26.0,
}


class LinUCB:
    """Disjoint Linear Upper Confidence Bound contextual bandit."""

    def __init__(self, n_arms: int, n_features: int, alpha: float = 0.3):
        self.n_arms = n_arms
        self.n_features = n_features
        self.alpha = alpha
        self.A = [np.identity(n_features) for _ in range(n_arms)]
        self.b = [np.zeros((n_features, 1)) for _ in range(n_arms)]

    def score_arm(self, arm: int, context: np.ndarray) -> float:
        x = np.asarray(context, dtype=float).reshape(-1, 1)
        A_inv = np.linalg.inv(self.A[arm])
        theta = A_inv @ self.b[arm]
        mean_est = float((theta.T @ x)[0, 0])
        bonus = float(self.alpha * np.sqrt((x.T @ A_inv @ x)[0, 0]))
        return round(mean_est + bonus, 4)

    def select_arm_with_score(
        self, context: np.ndarray, explore: bool = True
    ) -> tuple[int, float, dict[str, float]]:
        x = np.asarray(context, dtype=float).reshape(-1, 1)
        p_values = []
        ucb_scores = []
        for arm in range(self.n_arms):
            A_inv = np.linalg.inv(self.A[arm])
            theta = A_inv @ self.b[arm]
            mean_est = float((theta.T @ x)[0, 0])
            bonus = float(self.alpha * np.sqrt((x.T @ A_inv @ x)[0, 0]))
            ucb = mean_est + bonus
            ucb_scores.append(ucb)
            p_values.append(ucb if explore else mean_est)
        best_arm = int(np.argmax(p_values))
        all_scores = {
            ACTIONS[idx]: round(float(score), 4)
            for idx, score in enumerate(ucb_scores)
            if idx < len(ACTIONS)
        }
        return best_arm, round(float(ucb_scores[best_arm]), 4), all_scores

    def score_all_arms(self, context: np.ndarray) -> dict[str, float]:
        return {
            ACTIONS[idx]: self.score_arm(idx, context)
            for idx in range(min(self.n_arms, len(ACTIONS)))
        }

    def select_arm(self, context: np.ndarray, explore: bool = True) -> int:
        arm_index, _, _ = self.select_arm_with_score(context, explore=explore)
        return arm_index

    def update(self, arm: int, context: np.ndarray, reward: float):
        x = np.asarray(context, dtype=float).reshape(-1, 1)
        self.A[arm] += x @ x.T
        self.b[arm] += float(reward) * x


def normalize_task_category(task_category: str) -> str:
    """Normalize arbitrary task names into one of the 4 cognitive categories."""
    key = str(task_category).strip().lower()
    if key in _TASK_ALIASES:
        return _TASK_ALIASES[key]
    for alias, canonical in _TASK_ALIASES.items():
        if alias in key:
            return canonical
    return "administrative"


def build_context_vector(
    task_category: str,
    fatigue: float,
    stress: float,
    has_caffeine: bool,
) -> np.ndarray:
    """Build the 7-feature context vector for LinUCB."""
    canonical = normalize_task_category(task_category)
    fatigue_clamped = float(np.clip(fatigue, 0.0, 1.0))
    stress_clamped = float(np.clip(stress, 0.0, 1.0))
    caffeine_val = 1.0 if has_caffeine else 0.0

    return np.array(
        [
            1.0 if canonical == "analytical" else 0.0,
            1.0 if canonical == "reading" else 0.0,
            1.0 if canonical == "creative" else 0.0,
            1.0 if canonical == "administrative" else 0.0,
            fatigue_clamped,
            stress_clamped,
            caffeine_val,
        ],
        dtype=float,
    )


def calculate_dynamic_duration(
    task_category: str,
    fatigue: float,
    stress: float,
    has_caffeine: bool = False,
    caffeine_mg: float | None = None,
) -> int:
    """Compute session duration in minutes (clamped to [15, 50]) from cognitive load, fatigue/stress, and caffeine_mg."""
    canonical = normalize_task_category(task_category)
    base_minutes = _TASK_BASE_MINUTES[canonical]

    fatigue_clamped = float(np.clip(fatigue, 0.0, 1.0))
    stress_clamped = float(np.clip(stress, 0.0, 1.0))

    # Higher fatigue and stress shorten sustainable uninterrupted focus blocks.
    fatigue_reduction = fatigue_clamped * 14.0
    stress_reduction = stress_clamped * 10.0

    # Scale caffeine alertness boost by caffeine_mg (e.g., Matcha 70mg, Coffee 95mg, Tea 40mg),
    # attenuated when stress is already high.
    resolved_mg = (
        float(np.clip(caffeine_mg, 0.0, 300.0))
        if caffeine_mg is not None
        else (80.0 if has_caffeine else 0.0)
    )
    caffeine_factor = min(1.25, resolved_mg / 80.0)
    caffeine_boost = 6.0 * caffeine_factor * (1.0 - 0.35 * stress_clamped)

    raw_duration = base_minutes - fatigue_reduction - stress_reduction + caffeine_boost
    return int(max(15, min(50, round(raw_duration))))


class _LinUCBUnpickler(pickle.Unpickler):
    """Ensure pickled LinUCB models load regardless of __main__ vs module import path."""

    def find_class(self, module, name):
        if name == "LinUCB":
            return LinUCB
        return super().find_class(module, name)


def load_linucb_model(model_path: str | None = None) -> LinUCB:
    """Load the trained LinUCB model from backend/linucb_model.pkl."""
    if model_path is None:
        base_dir = os.path.dirname(os.path.abspath(__file__))
        model_path = os.path.join(base_dir, "linucb_model.pkl")
    with open(model_path, "rb") as f:
        return _LinUCBUnpickler(f).load()
