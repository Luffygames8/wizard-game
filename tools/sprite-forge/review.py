#!/usr/bin/env python3
"""Check, preview and compare walk-frame sets (any cell size). Development tool; never writes into src/.

  tools/sprite-forge/.venv/bin/python tools/sprite-forge/review.py --out OUT \
      --set current=DIR --set candidate=DIR [--cell 32x48] [--feet-row 46] [--zoom 8]

A set is a folder of PNGs named <name>_<direction>_<pose>.png. Direction: s w e n (or down left right up).
Pose: stepA idle stepB (or stepL stand stepR), or 0..7 for an eight-frame cycle.
The first set is the reference the others are compared with. OUT gets report.json, frames-<set>.png
(enlarged), sheet-<set>.png (game order s,w,e,n), compare.webp (animated) and index.html (walk about).
Exit 1 if any set has a hard failure (wrong size, soft alpha, missing frame, feet off the baseline).
These checks do not judge whether the movement looks good: look at compare.webp.
"""
import argparse, base64, io, json, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
QC = HERE / ".upstream/skills/generate2dsprite/scripts/sheet_qc.py"
DIRS = {"s": "s", "down": "s", "w": "w", "left": "w", "e": "e", "right": "e", "n": "n", "up": "n"}
POSES = {"stepa": "A", "stepl": "A", "idle": "I", "stand": "I", "stepb": "B", "stepr": "B"}
NAMES = {"s": "down", "w": "left", "e": "right", "n": "up"}
STEP_MS = 140          # one tile step in the game (src/ui/world/config.ts); a walk cycle is two tiles
BG = (90, 120, 90, 255)

def load(folder):
    found = {}
    for p in sorted(Path(folder).glob("*.png")):
        m = re.match(r".+_(s|w|e|n|down|left|right|up)_(\w+)$", p.stem, re.I)
        if not m: continue
        pose = m[2].lower()
        key = POSES.get(pose, int(pose) if pose.isdigit() else None)
        if key is not None: found.setdefault(DIRS[m[1].lower()], {})[key] = (p, Image.open(p).convert("RGBA"))
    return found

def cycle(frames):
    """Playback order: the game plays step A, stand, step B, stand."""
    return ["A", "I", "B", "I"] if "A" in frames else sorted(k for k in frames if isinstance(k, int))

def check(found, cell, feet):
    fails, info = [], {}
    for d in "swen":
        f = found.get(d, {})
        need = ["A", "I", "B"] if "A" in f else list(range(8))
        missing = [k for k in need if k not in f]
        if missing: fails.append(f"{d}: missing {missing}"); continue
        for k, (p, im) in f.items():
            if im.size != cell: fails.append(f"{p.name}: size {im.size}, want {cell}"); continue
            alpha = set(im.getchannel("A").tobytes())
            if alpha - {0, 255}: fails.append(f"{p.name}: partly transparent pixels")
            box = im.getbbox()
            if not box: fails.append(f"{p.name}: empty"); continue
            if box[3] - 1 != feet: fails.append(f"{p.name}: lowest pixel row {box[3]-1}, want {feet}")
            if box[0] == 0 or box[2] == cell[0] or box[1] == 0: fails.append(f"{p.name}: touches the cell edge")
        heights = [im.getbbox()[3] - im.getbbox()[1] for _, im in f.values() if im.getbbox()]
        info[d] = {"frames": len(f), "heightRange": [min(heights), max(heights)],
                   "colours": len({c for _, im in f.values() for c in (im.getpixel((x, y)) for y in range(im.height) for x in range(im.width)) if c[3]})}
    return fails, info

def toolkit_qc(found, d):
    """Agent Sprite Forge sheet_qc on one direction (duplicates, drift, baselines, loop seam)."""
    if not QC.exists(): return {"skipped": "run tools/sprite-forge/setup.sh first"}
    files = [str(found[d][k][0]) for k in cycle(found[d])]
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "qc"
        subprocess.run([sys.executable, "-B", str(QC), "frames", "--frames", *files, "--cycle", "walk",
                        "--facing", "left" if d == "w" else "right", "--output-dir", str(out)], capture_output=True)
        report = out / "sheet-qc.json"
        if not report.exists(): return {"error": "sheet_qc did not report"}
        j = json.loads(report.read_text())
        return {"status": j.get("status"), "checks": {c["id"]: c["status"] for c in j.get("checks", [])}}

def grid(found, cell, zoom, label):
    keys = max((cycle(found[d]) if "A" not in found[d] else ["A", "I", "B"] for d in found), key=len)
    w, h = cell[0] * zoom, cell[1] * zoom
    out = Image.new("RGBA", (w * len(keys), (h + 14) * 4), BG); dr = ImageDraw.Draw(out)
    for r, d in enumerate("swen"):
        for c, k in enumerate(keys):
            out.alpha_composite(found[d][k][1].resize((w, h), Image.NEAREST), (c * w, r * (h + 14) + 14))
            dr.text((c * w + 3, r * (h + 14) + 2), f"{label} {NAMES[d]} {k}", fill="white")
    return out

def sheet(found, cell):
    rows = []
    for d in "swen":
        rows.append([found[d][k][1] for k in (["A", "I", "B"] if "A" in found[d] else cycle(found[d]))])
    out = Image.new("RGBA", (cell[0] * max(map(len, rows)), cell[1] * 4))
    for r, row in enumerate(rows):
        for c, im in enumerate(row): out.paste(im, (c * cell[0], r * cell[1]))
    return out

def compare(sets, cell, zoom):
    w, h, tick = cell[0] * zoom, cell[1] * zoom, 35
    shots = []
    for t in range(0, STEP_MS * 2 * 3, tick):     # three cycles at real walking speed, then three at quarter speed
        shots.append((t, tick))
    shots += [(t, tick * 4) for t in range(0, STEP_MS * 2 * 3, tick)]
    frames, durations = [], []
    for t, ms in shots:
        out = Image.new("RGBA", (w * 4, (h + 16) * len(sets)), BG); dr = ImageDraw.Draw(out)
        for r, (label, found) in enumerate(sets):
            dr.text((4, r * (h + 16) + 3), label + ("   (quarter speed)" if ms > tick else "   (game speed)"), fill="white")
            for c, d in enumerate("swen"):
                order = cycle(found[d]); k = order[int(t / (STEP_MS * 2) * len(order)) % len(order)]
                out.alpha_composite(found[d][k][1].resize((w, h), Image.NEAREST), (c * w, r * (h + 16) + 16))
        frames.append(out.convert("RGB")); durations.append(ms)
    return frames, durations

def page(sets, cell):
    def uri(im):
        b = io.BytesIO(); im.save(b, "PNG"); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
    data = [{"label": label, "dirs": {d: [uri(found[d][k][1]) for k in cycle(found[d])] for d in "swen"}} for label, found in sets]
    return PAGE.replace("__DATA__", json.dumps(data)).replace("__W__", str(cell[0])).replace("__H__", str(cell[1]))

PAGE = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Walk preview (experiment)</title><meta name="claude:search" content="Animated side by side preview of walking pixel sprites. Pick a direction with arrows or buttons and change speed and zoom.">
<style>body{background:#1d241d;color:#f3dec0;font:14px sans-serif;margin:8px;text-align:center}canvas{image-rendering:pixelated;background:#5a785a;max-width:100%;touch-action:none}
button{font-size:20px;min-width:52px;min-height:44px;margin:2px}label{margin:0 6px}</style>
<p>Experimental walk frames. Arrow keys or the buttons pick a direction. Every set walks at the same speed.</p>
<canvas id=c></canvas><div><button data-d=w>&#8592;</button><button data-d=n>&#8593;</button><button data-d=s>&#8595;</button><button data-d=e>&#8594;</button></div>
<div><label>speed <input id=sp type=range min=10 max=200 value=50></label><label><input id=mv type=checkbox checked>move over ground</label><label>zoom <input id=z type=range min=1 max=8 value=4></label></div>
<p id=info></p>
<script>const sets=__DATA__,W=__W__,H=__H__,c=document.getElementById('c'),x=c.getContext('2d');let d='e',t=0,last=0,off=0;
for(const s of sets)for(const k in s.dirs)s.dirs[k]=s.dirs[k].map(u=>{const i=new Image();i.src=u;return i});
document.querySelectorAll('button').forEach(b=>b.onclick=()=>d=b.dataset.d);
addEventListener('keydown',e=>{const k={ArrowLeft:'w',ArrowRight:'e',ArrowUp:'n',ArrowDown:'s'}[e.key];if(k){d=k;e.preventDefault()}});
function draw(now){const sp=document.getElementById('sp').value/100,z=+document.getElementById('z').value,T=Math.round(W),cw=W*2*z,dt=Math.min(100,now-last||0);last=now;t+=dt*sp;
if(document.getElementById('mv').checked)off=(off+dt*sp*32/140)%64;
c.width=cw*sets.length;c.height=(H+14)*z+18;x.imageSmoothingEnabled=false;
sets.forEach((s,i)=>{const ox=i*cw;x.save();x.beginPath();x.rect(ox,0,cw-2,c.height);x.clip();
const vx=d=='e'?-1:d=='w'?1:0,vy=d=='s'?-1:d=='n'?1:0;x.fillStyle='#4e6a4e';
for(let a=-3;a<8;a++)for(let b=-3;b<9;b++)if((a+b)&1)x.fillRect(ox+(a*32+vx*off)*z,(b*32+vy*off-18)*z+18,32*z,32*z);
const f=s.dirs[d],n=f.length,k=Math.floor(t/280*n)%n;x.drawImage(f[k],ox+W*z/2,18,W*z,H*z);x.restore();x.fillStyle='#fff';x.fillText(s.label+'  frame '+(k+1)+'/'+n,ox+4,12)});
requestAnimationFrame(draw)}requestAnimationFrame(draw);</script>"""

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--set", action="append", required=True, metavar="LABEL=DIR")
    a.add_argument("--out", type=Path, required=True)
    a.add_argument("--cell", default="32x48"); a.add_argument("--feet-row", type=int, default=46); a.add_argument("--zoom", type=int, default=8)
    args = a.parse_args()
    if (HERE.parents[1] / "src") in args.out.resolve().parents: a.error("--out must not be inside src/")
    cell = tuple(map(int, args.cell.split("x")))
    sets, report, failed = [], {}, False
    for spec in args.set:
        label, folder = spec.split("=", 1); found = load(folder)
        fails, info = check(found, cell, args.feet_row)
        report[label] = {"failures": fails, "directions": info}
        if fails: failed = True; print(f"{label}: FAIL\n  " + "\n  ".join(fails)); continue
        report[label]["spriteForgeQc"] = {d: toolkit_qc(found, d) for d in "swen"}
        sets.append((label, found))
    args.out.mkdir(parents=True, exist_ok=True)
    for label, found in sets:
        grid(found, cell, args.zoom, label).save(args.out / f"frames-{label}.png")
        sheet(found, cell).save(args.out / f"sheet-{label}.png")
    if sets:
        frames, durations = compare(sets, cell, max(1, args.zoom // 2))
        frames[0].save(args.out / "compare.webp", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        (args.out / "index.html").write_text(page(sets, cell))
    (args.out / "report.json").write_text(json.dumps(report, indent=1) + "\n")
    print(json.dumps({"out": str(args.out), "sets": [s[0] for s in sets], "failed": failed}))
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
