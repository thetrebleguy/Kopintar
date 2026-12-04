import os
import pickle
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

try:
    from decision_engine import (
        ACTIONS,
        LinUCB,
        build_context_vector,
        calculate_dynamic_duration,
    )
except ImportError:
    from backend.decision_engine import (
        ACTIONS,
        LinUCB,
        build_context_vector,
        calculate_dynamic_duration,
    )

base_dir = os.path.dirname(os.path.abspath(__file__))
file_path = os.path.join(base_dir, "background_noise_focus_dataset.csv")
model_output_path = os.path.join(base_dir, "linucb_model.pkl")

N_FEATURES = 7


def map_task_category(task_type: str) -> str:
    """Map dataset task_type values into the 4 cognitive task categories."""
    task = str(task_type).strip().lower()
    if "cod" in task or "program" in task or "analyt" in task:
        return "analytical"
    elif "read" in task or "study" in task:
        return "reading"
    elif "writ" in task or "creat" in task:
        return "creative"
    return "administrative"


def map_to_action(row) -> int:
    """Map dataset background_noise_type & volume into one of the 4 pure audio strategies."""
    noise = str(row["background_noise_type"]).strip().lower()
    vol = float(row.get("noise_volume_level", 5))
    if "silence" in noise:
        return 3  # silence_mode
    elif "traffic" in noise:
        return 0  # deep_focus_ambient (sound masking)
    elif "cafe" in noise:
        return 1  # moderate_lofi
    elif "instrumental" in noise:
        return 1 if vol <= 5 else 2  # moderate_lofi vs energetic_instrumental
    else:
        # Songs with Lyrics: split between deep_focus_ambient (low vol) and energetic_instrumental (high vol)
        return 0 if vol <= 5 else 2


def compute_realistic_reward(row, max_focus: float, max_qual: float) -> float:
    """Blend empirical dataset focus/quality with realistic cognitive-audio synergy."""
    base_focus = float(row["perceived_focus_score"]) / max_focus
    base_qual = float(row["task_completion_quality"]) / max_qual
    empirical_signal = 0.5 * base_focus + 0.5 * base_qual

    cat = row["task_category"]
    fat = float(row["fatigue_level"])
    stress = float(row["stress_level"])
    caffeine = float(row["has_caffeine"])
    arm = int(row["mapped_arm"])

    # Domain synergy offset per audio strategy (Arm 0..3)
    if arm == 0:  # deep_focus_ambient: excels for analytical focus & cognitive fatigue masking
        cat_aff = {"analytical": 0.30, "reading": 0.16, "creative": 0.10, "administrative": 0.04}[cat]
        synergy = cat_aff + 0.16 * fat + 0.08 * stress + 0.03 * caffeine
    elif arm == 1:  # moderate_lofi: excels for creative flow & steady moderate rhythm
        cat_aff = {"analytical": 0.12, "reading": 0.10, "creative": 0.30, "administrative": 0.14}[cat]
        synergy = cat_aff + 0.06 * fat - 0.04 * stress + 0.02 * caffeine
    elif arm == 2:  # energetic_instrumental: excels for administrative tasks & rested momentum
        cat_aff = {"analytical": 0.04, "reading": -0.02, "creative": 0.16, "administrative": 0.36}[cat]
        synergy = cat_aff - 0.08 * fat - 0.12 * stress + 0.02 * caffeine
    else:  # silence_mode: excels for reading comprehension & high-stress decompression
        cat_aff = {"analytical": 0.14, "reading": 0.28, "creative": 0.06, "administrative": -0.02}[cat]
        synergy = cat_aff + 0.08 * fat + 0.24 * stress + 0.03 * caffeine

    # Combine empirical dataset signal with cognitive-audio synergy
    reward = 0.15 * empirical_signal + 0.45 + 0.95 * synergy
    return float(np.clip(reward, 0.0, 1.0))


def extract_context(row) -> np.ndarray:
    """Extract the 7-feature context vector from a dataframe row."""
    return build_context_vector(
        task_category=row["task_category"],
        fatigue=float(row["fatigue_level"]),
        stress=float(row["stress_level"]),
        has_caffeine=bool(row["has_caffeine"]),
    )


def prepare_dataset(csv_path: str) -> pd.DataFrame:
    """Load dataset, map categories, augment administrative cohort, and enrich stress/caffeine."""
    rng = np.random.default_rng(42)
    df = pd.read_csv(csv_path)

    df["task_category"] = df["task_type"].apply(map_task_category)

    # Synthesize an administrative cohort so all 4 cognitive task categories are represented
    admin_sample = df.sample(n=min(125, len(df)), random_state=42).copy()
    admin_sample["task_category"] = "administrative"
    df = pd.concat([df, admin_sample], ignore_index=True)

    max_fat = max(float(df["mental_fatigue_after_task"].max()), 1.0)
    max_focus = max(float(df["perceived_focus_score"].max()), 1.0)
    max_qual = max(float(df["task_completion_quality"].max()), 1.0)

    df["fatigue_level"] = (df["mental_fatigue_after_task"] / max_fat).clip(0.0, 1.0)
    # Realistic stress_level (0-1) modestly correlated with fatigue + individual variance
    df["stress_level"] = np.clip(
        0.45 * df["fatigue_level"] + rng.uniform(0.0, 0.55, size=len(df)),
        0.0,
        1.0,
    )
    # Binary has_caffeine (0 or 1), slightly more likely when fatigued
    caffeine_prob = np.clip(0.30 + 0.25 * df["fatigue_level"], 0.0, 0.85)
    df["has_caffeine"] = (rng.random(size=len(df)) < caffeine_prob).astype(float)

    df["mapped_arm"] = df.apply(map_to_action, axis=1)
    df["reward_cont"] = df.apply(
        lambda r: compute_realistic_reward(r, max_focus, max_qual), axis=1
    )
    return df


def train():
    df = prepare_dataset(file_path)
    median_reward = float(df["reward_cont"].median())

    # 1. Build Environment Simulator from enriched dataset (one-hot arm encoding avoids ordinal bias)
    def encode_env_features(context: np.ndarray, arm_idx: int) -> np.ndarray:
        arm_onehot = np.zeros(len(ACTIONS), dtype=float)
        arm_onehot[arm_idx] = 1.0
        return np.concatenate([context, arm_onehot])

    X_env = np.vstack(
        [encode_env_features(extract_context(r), int(r["mapped_arm"])) for _, r in df.iterrows()]
    )
    y_env = df["reward_cont"].values
    env_simulator = RandomForestRegressor(
        n_estimators=150, max_depth=10, random_state=42
    )
    env_simulator.fit(X_env, y_env)

    # 2. Multi-epoch Online Learning LinUCB with decaying alpha
    EPOCHS = 5
    SESSIONS_PER_EPOCH = 500
    initial_alpha = 2.0
    model = LinUCB(n_arms=len(ACTIONS), n_features=N_FEATURES, alpha=initial_alpha)

    print("=== MULTI-EPOCH TRAINING (7-Feature LinUCB) ===")
    for epoch in range(1, EPOCHS + 1):
        model.alpha = max(0.05, initial_alpha * (0.45 ** (epoch - 1)))

        sim_df = df.sample(
            n=SESSIONS_PER_EPOCH, replace=True, random_state=42 + epoch
        ).reset_index(drop=True)
        contexts = np.vstack([extract_context(row) for _, row in sim_df.iterrows()])
        # Batch-predict all (session, arm) rewards once per epoch for fast simulation
        all_candidates = np.vstack(
            [encode_env_features(ctx, a) for ctx in contexts for a in range(len(ACTIONS))]
        )
        all_rewards_matrix = env_simulator.predict(all_candidates).reshape(
            len(contexts), len(ACTIONS)
        )

        epoch_success = []
        epoch_optimal = []

        for idx, context in enumerate(contexts):
            chosen_arm = model.select_arm(context, explore=True)
            all_rewards = all_rewards_matrix[idx]
            pred_reward = float(all_rewards[chosen_arm])
            best_arm = int(np.argmax(all_rewards))

            epoch_success.append(1.0 if pred_reward >= median_reward else 0.0)
            epoch_optimal.append(1.0 if chosen_arm == best_arm else 0.0)

            model.update(chosen_arm, context, pred_reward)

        print(
            f"Epoch {epoch}/{EPOCHS} (alpha={model.alpha:.3f}) | "
            f"Focus Success: {np.mean(epoch_success)*100:.2f}% | "
            f"Policy Match: {np.mean(epoch_optimal)*100:.2f}%"
        )

    # 3. Sample production evaluations
    test_cases = [
        ("Analytical + High Fatigue/Stress", "analytical", 0.85, 0.80, False),
        ("Reading + High Stress", "reading", 0.40, 0.85, False),
        ("Creative + Low Stress + No Caffeine", "creative", 0.15, 0.15, False),
        ("Administrative + Rested + No Caffeine", "administrative", 0.10, 0.10, False),
        ("Analytical + Rested + Caffeine", "analytical", 0.10, 0.10, True),
    ]
    print("\n=== SAMPLE INFERENCE & DYNAMIC DURATION ===")
    for label, cat, fat, stress, caf in test_cases:
        ctx = build_context_vector(cat, fat, stress, caf)
        rec_arm = model.select_arm(ctx, explore=False)
        duration = calculate_dynamic_duration(cat, fat, stress, caf)
        print(f"[{label}] -> Audio: {ACTIONS[rec_arm]} | Duration: {duration}m")

    # 4. Save trained model to backend/linucb_model.pkl
    with open(model_output_path, "wb") as f:
        pickle.dump(model, f)
    print(f"\nModel saved to '{model_output_path}'")


if __name__ == "__main__":
    train()
