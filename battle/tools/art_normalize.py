# 統一畫風：去白邊、顏色往同一個目標拉、小兵補上跟武將一樣的咖啡色描邊
import sys, glob, os, colorsys
import numpy as np
from PIL import Image, ImageFilter
# 用法：python3 art_normalize.py 原圖資料夾/ 輸出資料夾/
# 新生的武將、小兵圖都先跑一次，再放進 battle/img/（小兵零件 sq_* 會多 6px 邊，SQC 座標要 +6）
SRC=sys.argv[1]
DST=sys.argv[2]
T_SAT, T_VAL = 0.36, 0.63
OUT_RGB = np.array([59, 36, 22], np.float32)   # 築城守土式描邊：深咖啡
def stats(a):
    m = a[..., 3] > 200; p = a[m][:, :3].astype(np.float32) / 255
    mx = p.max(1); mn = p.min(1); s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return s.mean(), mx.mean()
def defringe(a):
    rgb = a[..., :3].astype(np.float32); al = a[..., 3].astype(np.float32)
    solid = al > 240
    acc = np.zeros_like(rgb); cnt = np.zeros(al.shape, np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            sh = np.roll(np.roll(solid, dy, 0), dx, 1); c = np.roll(np.roll(rgb, dy, 0), dx, 1)
            acc += c * sh[..., None]; cnt += sh
    edge = (al < 250) & (al > 0) & (cnt > 0)
    rgb[edge] = acc[edge] / cnt[edge][:, None]
    al[(al < 90)] = 0                      # 很淡的白霧直接去掉
    a = a.copy(); a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8); a[..., 3] = al.astype(np.uint8); return a
def grade(a):
    s, v = stats(a); ks = np.clip(T_SAT / max(s, 1e-3), 0.85, 1.6); kv = np.clip(T_VAL / max(v, 1e-3), 0.92, 1.1)
    rgb = a[..., :3].astype(np.float32) / 255; gray = rgb.mean(2, keepdims=True)
    rgb = gray + (rgb - gray) * ks; rgb = np.clip(rgb * kv, 0, 1)
    a = a.copy(); a[..., :3] = (rgb * 255).astype(np.uint8); return a, s, v, ks, kv
def outline(a, w):
    im = Image.fromarray(a); al = im.split()[3].point(lambda x: 255 if x > 128 else 0)
    pad = 6; big = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0)); big.paste(im, (pad, pad))
    ab = Image.new('L', big.size, 0); ab.paste(al, (pad, pad)); dil = ab.filter(ImageFilter.MaxFilter(w * 2 + 1))
    base = Image.new('RGBA', big.size, tuple(int(x) for x in OUT_RGB) + (0,)); base.putalpha(dil)
    base.alpha_composite(big); return np.array(base), pad
os.makedirs(DST, exist_ok=True)
for f in sorted(glob.glob(SRC + '*.png')):
    n = os.path.basename(f); a = np.array(Image.open(f).convert('RGBA'))
    a = defringe(a); a, s, v, ks, kv = grade(a); note = ''
    if n.startswith('sq_'):            # 小兵本來沒有描邊 → 補上，粗細照圖的大小
        w = 3; a, pad = outline(a, w); note = f'outline {w}px pad {pad}'
    Image.fromarray(a).save(DST + n, optimize=True)
    print(f'{n:22s} sat {s:.2f}->x{ks:.2f}  val {v:.2f}->x{kv:.2f}  {note}')
