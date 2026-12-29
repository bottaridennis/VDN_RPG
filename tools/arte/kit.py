"""Adatta all’interfaccia i pezzi scelti dal «Classic Dark Fantasy RPG UI Kit» di Amompharetus (CC0).
Uso: python3 -I tools/arte/kit.py <cartella estratta del pacchetto>
Il ferro del pacchetto è bluastro e l’ottone molto scuro: qui si scaldano e si schiariscono, perché stiano accanto a cuoio, bronzo e pergamena."""
import sys, numpy as np
from pathlib import Path; from PIL import Image
K = Path(sys.argv[1]); K = next(p.parent for p in K.rglob('png') if p.is_dir()) / 'png'; OUT = Path(__file__).resolve().parents[2] / 'src/ui/img/kit'; OUT.mkdir(parents=True, exist_ok=True)
LUM = np.array([.30, .59, .11])
def carica(n): return np.asarray(Image.open(K / f'{n}.png').convert('RGBA')).astype(float) / 255
def tono(a, ottone=1.75, ferro=1.15):
    """Ottone: più luce e meno saturazione; ferro: tolta la dominante blu. I colori pieni (rosso, verde, pergamena) non cambiano."""
    c, l = a[..., :3], (a[..., :3] @ LUM)[..., None]; r, g, b = c[..., 0], c[..., 1], c[..., 2]; mx, mn = c.max(-1), c.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3)
    caldo = np.clip((sat - .34) / .2, 0, 1) * (r >= g) * (g >= b) * np.clip((g / np.maximum(r, 1e-3) - .5) / .12, 0, 1); scuro = 1 - np.clip((mx - .62) / .3, 0, 1)
    q = scuro[..., None]; tinta = np.array([1.29, 1.0, .60]) * q + np.array([1.14, .98, .70]) * (1 - q); oro = np.clip((l * tinta * (.85 - .15 * q) + c * (.15 + .15 * q)) * (.9 + (ottone - .9) * q), 0, 1)
    freddo = np.clip((b - r) / .05, 0, 1) * (sat < .5); grigio = np.clip((l * .72 + c * .28) * ferro * np.array([1.09, 1.0, .89]), 0, 1)
    out = c * (1 - caldo[..., None]) + oro * caldo[..., None]; out = out * (1 - freddo[..., None]) + grigio * freddo[..., None]
    return np.concatenate([np.clip(out, 0, 1), a[..., 3:]], -1)
def salva(a, n, q=92, w=None):
    i = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) if w else i; i.save(OUT / f'{n}.webp', quality=q, alpha_quality=100, method=6); return (OUT / f'{n}.webp').stat().st_size
def buca(a, m):
    """Toglie il riempimento: dentro la cornice si vede la materia del gioco. m: spessore del bordo in pixel."""
    a = a.copy(); a[m:-m, m:-m, 3] = 0; return a
tot = 0
for src, n, m in [('windows_panels/panel_stone_ornate', 'cornice', 34), ('windows_panels/panel_parchment_framed', 'foglio', 28), ('windows_panels/panel_tooltip', 'targa', 14)]: tot += salva(buca(tono(carica(src)), m), n)
for k in ('normal', 'hover', 'pressed', 'disabled'): tot += salva(tono(carica(f'buttons_tabs/btn_primary_{k}'), 1.15 if k == 'hover' else 1.75), f'pulsante_{k}'); tot += salva(tono(carica(f'buttons_tabs/btn_crimson_{k}')), f'rosso_{k}') if k != 'disabled' else 0
for k in ('normal', 'hover', 'selected'): tot += salva(tono(carica(f'slots_inventory/slot_{k}')), f'casella_{k}')
for src, n in [('hud_bars_globes/minimap_circle_frame', 'ghiera'), ('hud_bars_globes/bar_frame', 'barra'), ('hud_bars_globes/boss_bar_frame', 'barra_capo'), ('windows_panels/header_ribbon_gold', 'cartiglio'), ('windows_panels/divider_ornate_gold', 'fregio'), ('controls_widgets/checkbox_checked', 'spunta_si'), ('controls_widgets/checkbox_unchecked', 'spunta_no'), ('controls_widgets/slider_track', 'corsoio'), ('controls_widgets/slider_grabber_normal', 'cursore'), ('controls_widgets/dropdown_normal', 'tendina'), ('controls_widgets/scrollbar_grabber_v', 'scorri'), ('slots_inventory/status_frame_buff', 'stato_bene'), ('slots_inventory/status_frame_debuff', 'stato_male')]: tot += salva(tono(carica(src)), n)
for n in ('gauntlet', 'sword', 'interact', 'spell', 'locked'):
    a = carica(f'cursors/cursor_{n}'); i = Image.fromarray((a * 255 + .5).astype('u1'))
    for w, s in ((32, ''), (64, '@2')): p = OUT / f'punt_{n}{s}.png'; (i.resize((w, w), Image.LANCZOS) if w < 64 else i).save(p, optimize=True); tot += p.stat().st_size
print(f'{len(list(OUT.iterdir()))} pezzi, {tot // 1024} KB')
