"""python make_notebook.py <thư mục ra>: gói cả phòng thí nghiệm thành một sổ Kaggle tự đủ."""
import json, sys, pathlib
D = pathlib.Path(__file__).parent; cells = []; md = lambda t: cells.append(dict(cell_type='markdown', metadata={}, source=t)); code = lambda t: cells.append(dict(cell_type='code', metadata={}, source=t, outputs=[], execution_count=None))
md('# Bộ não chung cho cư dân thế giới anime 3D\n**NGUYỄN SỸ HIỆP**, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên\n\nChín cấu hình, mỗi cấu hình ba hạt giống. Chấm trên bản đồ, tính cách và thời tiết chưa từng gặp (hạt giống 70000 trở lên).')
for f in ('sim.py', 'model.py', 'train.py', 'evaluate.py', 'community.py', 'report.py', 'export.py'): code(f'%%writefile {f}\n' + (D / f).read_text())
code('''import os, subprocess, sys, time, torch, json, itertools
gpus = torch.cuda.device_count(); print(torch.__version__, 'GPU:', [torch.cuda.get_device_name(i) for i in range(gpus)], 'CPU:', os.cpu_count()); os.makedirs('ck', exist_ok=True); os.makedirs('thu', exist_ok=True)
def env(i, cuda=True, **k): e = dict(os.environ, OMP_NUM_THREADS='1', LIFE_TEST='70000', **k); e.update(LIFE_DEVICE='cuda', CUDA_VISIBLE_DEVICES=str(i % gpus)) if cuda else None; return e
def tryit(cuda, envs): t = time.time(); r = subprocess.run([sys.executable, 'train.py', 'full', '99', '16', 'thu'], env=env(0, cuda, LIFE_ENVS=str(envs)), capture_output=True, text=True); print('GPU' if cuda else 'CPU', r.stdout[-300:], r.stderr[-900:]); return time.time() - t if r.returncode == 0 else 1e9
tg = tryit(True, 128) if gpus else 1e9; tc = tryit(False, 48); GPU = tg < 1e9 and tg / 128 * 2 < tc / 48 * 2.5; ENVS = 128 if GPU else 48; SEC = (tg if GPU else tc) / 16; print('chọn', 'GPU' if GPU else 'CPU', 'mỗi vòng', round(SEC, 2), 'giây')''')
code('''names = ['full', 'mlp', 'mappo', 'no_personality', 'no_memory', 'no_intrinsic', 'no_social', 'no_diversity', 'plain']; jobs = [(n, s) for s in range(3) for n in names]; W = 4
ITERS = int(max(80, min(300, 1.2 * 3600 * W / len(jobs) / (SEC * (1.6 if GPU else 1.1))))); print(len(jobs), 'lượt,', ITERS, 'vòng'); run = []; t0 = time.time(); k = 0
while jobs or run:
    while jobs and len(run) < W: n, s = jobs.pop(0); run.append((n, s, subprocess.Popen([sys.executable, 'train.py', n, str(s), str(ITERS), 'ck'], env=env(k, GPU, LIFE_ENVS=str(ENVS)), stdout=open(f'thu/{n}_{s}.log', 'w'), stderr=subprocess.STDOUT))); k += 1
    time.sleep(3)
    for r in run[:]:
        if r[2].poll() is not None: run.remove(r); print(round((time.time() - t0) / 60, 1), 'phút', open(f'thu/{r[0]}_{r[1]}.log').read()[-400:].strip(), flush=True)''')
code('''e = env(0, False, ); e['OMP_NUM_THREADS'] = '4'
r = subprocess.run([sys.executable, 'evaluate.py', 'ck', '.'], env=e, capture_output=True, text=True); print(r.stdout[-3500:], r.stderr[-1500:])
J = json.load(open('ket_qua.json')); best = 'ck/' + J['chon']['tep']
for c in (['community.py', best, '.'], ['report.py', '.', 'ck'], ['export.py', best, 'brain.json', 'brain_mau.json']): r = subprocess.run([sys.executable, *c], env=e, capture_output=True, text=True); print(c[0], r.stdout[-2500:], r.stderr[-1500:])
for n, g in J['cong'].items(): print(n, 'ĐẠT' if all(g.values()) else 'trượt: ' + ', '.join(k for k, v in g.items() if not v))
import shutil; [shutil.move(f'ck/{f}', f) for f in os.listdir('ck')]; json.dump(dict(gpu=GPU, envs=ENVS, iters=ITERS, giay=round(time.time() - t0)), open('chay.json', 'w'))''')
code('''from IPython.display import Image, display
for f in ('duong_hoc.png', 'so_sanh.png', 'cong_dong.png', 'phat_lai.gif'):
    if os.path.exists(f): display(Image(f))''')
O = pathlib.Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True); json.dump(dict(cells=cells, metadata=dict(kernelspec=dict(display_name='Python 3', language='python', name='python3'), language_info=dict(name='python')), nbformat=4, nbformat_minor=4), open(O / 'Bo_nao_chung.ipynb', 'w'), ensure_ascii=False, indent=1)
json.dump(dict(id='nguynship/bo-nao-chung-the-gioi-anime-nsh', title='Bo nao chung the gioi anime NSH', code_file='Bo_nao_chung.ipynb', language='python', kernel_type='notebook', is_private=True, enable_gpu=True, enable_internet=True, dataset_sources=[], competition_sources=[], kernel_sources=[]), open(O / 'kernel-metadata.json', 'w'), indent=1)
