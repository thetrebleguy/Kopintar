import matplotlib.pyplot as plt

epochs = ['Epoch 1\n(α=0.500)', 'Epoch 2\n(α=0.300)', 'Epoch 3\n(α=0.180)', 'Epoch 4\n(α=0.108)', 'Epoch 5\n(α=0.065)']
focus_success = [64.60, 71.00, 73.20, 75.60, 75.20]
policy_match = [41.00, 48.80, 50.60, 50.60, 52.20]

plt.figure(figsize=(8, 4.5))
plt.plot(epochs, focus_success, marker='o', linewidth=2.5, color='#2563eb', label='Focus Success Rate (%)')
plt.plot(epochs, policy_match, marker='s', linewidth=2.5, linestyle='--', color='#16a34a', label='Policy Match Rate (%)')

# Tambahkan label angka di setiap titik
for i in range(len(epochs)):
    plt.annotate(f"{focus_success[i]}%", (epochs[i], focus_success[i]), textcoords="offset points", xytext=(0, 8), ha='center', fontsize=9, fontweight='bold', color='#1e40af')
    plt.annotate(f"{policy_match[i]}%", (epochs[i], policy_match[i]), textcoords="offset points", xytext=(0, -14), ha='center', fontsize=9, fontweight='bold', color='#166534')

plt.title('Kurva Pembelajaran Multi-Epoch LinUCB (Kopintar)', fontsize=12, fontweight='bold', pad=15)
plt.ylabel('Persentase (%)', fontsize=10)
plt.ylim(30, 85)
plt.grid(True, linestyle=':', alpha=0.6)
plt.legend(loc='lower right')
plt.tight_layout()

plt.savefig('learning_curve.png', dpi=300)
print("Grafik berhasil disimpan ke 'learning_curve.png'")