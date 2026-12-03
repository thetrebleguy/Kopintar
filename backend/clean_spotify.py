import pandas as pd
import os
base_dir = os.path.dirname(os.path.abspath(__file__))
file_path = os.path.join(base_dir, '278k_labelled_uri.csv')

# 1. Load dataset Spotify (sesuaikan nama file jika berbeda)
df = pd.read_csv(file_path)

# Hapus kolom index tak bernama jika ada
if "Unnamed: 0" in df.columns:
    df = df.drop(columns=["Unnamed: 0"])

# 2. Filter lagu yang cocok untuk fokus (minim vokal, bukan podcast/speech)
focus_df = df[
    (df["instrumentalness"] > 0.7) &
    (df["speechiness"] < 0.1) &
    (df["duration (ms)"] >= 60000) # Minimal durasi 1 menit
].copy()

# 3. Kategorikan audio berdasarkan Energy & Tempo (BPM)
def categorize_audio(row):
    if row["energy"] < 0.4 and row["tempo"] <= 95:
        return "deep_focus_ambient"   # Untuk energi rendah / tugas berat
    elif 0.4 <= row["energy"] <= 0.7 and 80 <= row["tempo"] <= 115:
        return "moderate_lofi"        # Untuk fokus stabil / ritme sedang
    else:
        return "energetic_instrumental" # Untuk tugas ringan / butuh boost

focus_df["audio_category"] = focus_df.apply(categorize_audio, axis=1)

# 4. Ambil maksimal 200 lagu per kategori agar ringan saat dipanggil API
clean_pool = (
    focus_df.groupby("audio_category", group_keys=True)
    .apply(lambda x: x.sample(n=min(len(x), 200), random_state=42))
    .reset_index(level=0)
)

# Simpan kolom yang dibutuhkan saja
cols_to_keep = ["uri", "audio_category", "energy", "tempo", "valence", "instrumentalness"]
output_path = os.path.join(base_dir, "clean_music_pool.csv")
clean_pool[cols_to_keep].to_csv(output_path, index=False)

print("=== HASIL CLEANING DATASET SPOTIFY ===")
print(f"Total data awal : {len(df):,} lagu")
print(f"Lolos filter    : {len(focus_df):,} lagu")
print(f"Disimpan ke pool: {len(clean_pool):,} lagu ({output_path})")
print("\nDistribusi per kategori:")
print(clean_pool["audio_category"].value_counts())