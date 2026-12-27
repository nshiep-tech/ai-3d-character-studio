"""python report.py <thư mục kết quả> <thư mục checkpoint>: vẽ đường học, so sánh, loại trừ, cộng đồng và đoạn phát lại."""
import sys, json, os, glob, torch, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.animation import FuncAnimation, PillowWriter
from sim import *; from evaluate import play, load
plt.rcParams.update({'font.size': 10, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.grid': True, 'grid.color': '#e6e9f0', 'axes.axisbelow': True, 'figure.facecolor': 'white'}); COL = ['#2f6fe0', '#e07b2f', '#1d9a6c', '#a04fc0', '#c0392b', '#6b7280', '#b08900', '#0e8a9a', '#d6487e']
NAME = {'full': 'Đầy đủ (GRU)', 'full_ban': 'Đầy đủ, học thêm giao tiếp', 'mlp': 'Không trí nhớ mạng', 'mappo': 'MAPPO', 'no_personality': 'Bỏ tính cách', 'no_memory': 'Bỏ trí nhớ', 'no_intrinsic': 'Bỏ tò mò', 'no_social': 'Bỏ quan hệ', 'no_diversity': 'Bỏ thưởng đa dạng', 'plain': 'PPO trơn', 'luat_cham_diem': 'Luật chấm điểm', 'thoi_khoa_bieu': 'Thời khóa biểu', 'ngau_nhien': 'Ngẫu nhiên'}
VN = ['nghỉ', 'ăn', 'học', 'làm việc', 'mua sắm', 'trò chuyện', 'đi dạo', 'thể dục', 'đọc sách', 'ngắm cảnh', 'câu cá', 'chăm hoa']
def head(f, t): f.suptitle(f'{t}\nNGUYỄN SỸ HIỆP, Trường Đại học CNTT&TT, Đại học Thái Nguyên', fontsize=11)
def main(d, ck):
    J = json.load(open(d + '/ket_qua.json')); M = J['bang']; nets = [n for n in NAME if n in J['chay']]
    f, ax = plt.subplots(figsize=(9, 4.6)); smooth = lambda y: [sum(y[max(0, i - 6):i + 1]) / len(y[max(0, i - 6):i + 1]) for i in range(len(y))]
    for c, n in zip(COL, nets): Y = [smooth([q[1] for q in r]) for r in J['duong_hoc'][n]]; k = min(map(len, Y)); m = [sum(y[i] for y in Y) / len(Y) for i in range(k)]; ax.plot(m, color=c, lw=1.8, label=NAME[n]); ax.fill_between(range(k), [min(y[i] for y in Y) for i in range(k)], [max(y[i] for y in Y) for i in range(k)], color=c, alpha=.1, lw=0)
    ax.set(xlabel='Vòng huấn luyện', ylabel='Thưởng trung bình mỗi nhịp'); ax.legend(ncol=2, fontsize=8, frameon=False); head(f, 'Đường học (trung bình và khoảng giữa các hạt giống)'); f.tight_layout(); f.savefig(d + '/duong_hoc.png', dpi=130); plt.close(f)
    ms = [('thuong', 'Thưởng'), ('muc_tieu', 'Hoàn thành mục tiêu'), ('da_dang', 'Đa dạng giữa người với người'), ('nhat_quan', 'Hợp tính cách'), ('giao_tiep', 'Trò chuyện có bạn'), ('tri_nho', 'Trí nhớ đổi quyết định'), ('lap_lai', 'Lặp lại việc cũ'), ('thich_nghi', 'Tránh mưa')]; al = [n for n in ['luat_cham_diem'] + nets]
    f, axs = plt.subplots(2, 4, figsize=(14, 7), sharey=True)
    for a, (k, t) in zip(axs.flat, ms): v = [M[n]['quen'][k] for n in al]; a.barh([NAME[n] for n in al], [q[0] for q in v], xerr=[q[1] for q in v], color=['#9aa3b5'] + ['#2f6fe0' if n == J['chon']['ten'] else '#a9c4f5' for n in nets], error_kw=dict(lw=1, ecolor='#40485a')); a.set_title(t, fontsize=10); a.invert_yaxis() if a is axs.flat[0] else None; a.grid(axis='y', visible=False)
    head(f, 'So sánh các mô hình và thí nghiệm loại trừ, trên bản đồ và hạt giống chưa từng gặp'); f.tight_layout(); f.savefig(d + '/so_sanh.png', dpi=120); plt.close(f)
    if os.path.exists(d + '/cong_dong.json'):
        C = json.load(open(d + '/cong_dong.json')); T = {'binh_thuong': 'Tính cách pha trộn', 'khong_tro_chuyen': 'Cấm trò chuyện', 'huong_noi': 'Toàn người kín đáo', 'coi_mo': 'Toàn người cởi mở'}; f, axs = plt.subplots(2, 3, figsize=(13, 7))
        for a, (k, t) in zip(axs.flat, [('ban_moi_nguoi', 'Số bạn thân mỗi người'), ('khong_ban', 'Tỉ lệ người chưa có bạn'), ('nhom_lon_nhat', 'Tỉ lệ người trong nhóm lớn nhất'), ('cum_ban', 'Bạn của bạn cũng là bạn'), ('biet_tin', 'Tỉ lệ người biết tin'), ('co_don', 'Nhu cầu gặp gỡ chưa thỏa')]):
            for c, n in zip(COL, C): a.plot([q['ngay'] for q in C[n][0]['theo_ngay']], [sum(r['theo_ngay'][i][k] for r in C[n]) / len(C[n]) for i in range(len(C[n][0]['theo_ngay']))], color=c, lw=2, label=T[n])
            a.set_title(t, fontsize=10); a.set_ylim(bottom=0); a.set_xlabel('Ngày')
        axs.flat[0].legend(fontsize=8, frameon=False); head(f, 'Khi các nhân vật tương tác: 20 người, 6 ngày'); f.tight_layout(); f.savefig(d + '/cong_dong.png', dpi=120); plt.close(f)
    c, net = load(f"{ck}/{J['chon']['tep']}"); _, _, s, tr = play(net=net, abl=c['cfg']['abl'], seed=int(os.environ.get('LIFE_TEST', 9000)) + 5, E=1, N=10, L=20, days=1, keep=True); xy = s.xy[0].tolist(); act = s.act[0].tolist()
    f, ax = plt.subplots(figsize=(6.4, 5.8)); ax.scatter(*zip(*xy), s=520, c='#eef2fb', edgecolors='#b9c5de'); [ax.text(x, y - 11, VN[a], ha='center', fontsize=7, color='#5b6478') for (x, y), a in zip(xy, act)]; pt = ax.scatter([0] * 10, [0] * 10, s=70, c=COL + ['#111827'], edgecolors='white', zorder=3); ti = ax.set_title(''); ax.grid(False)
    def draw(i): q = tr[i]; pt.set_offsets([[x + (j % 5 - 2) * 3.2, y + (j // 5) * 4 - 2] for j, (x, y) in enumerate(q['xy'])]); ti.set_text(f"{int(q['hour']):02d}:{int(q['hour'] % 1 * 60):02d}{'  mưa' if q['rain'] else ''}   mỗi chấm là một người"); return pt, ti
    FuncAnimation(f, draw, frames=range(0, len(tr), 2)).save(d + '/phat_lai.gif', PillowWriter(fps=8), dpi=70); plt.close(f)
if __name__ == '__main__': main(*sys.argv[1:3])
