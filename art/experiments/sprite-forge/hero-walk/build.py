#!/usr/bin/env python3
"""EXPERIMENT ONLY. Rebuild the hero's walk from the approved hero atlas, with code, no image model.

Head, hair and torso are the approved idle pixels (they only bob). Legs and swinging arms are drawn
by this script from a two-bone walk model in the hero's own colours. Deterministic. Reads
src/art/millbrook/hero.{png,json}; writes only under this folder (frames/).

  python3 art/experiments/sprite-forge/hero-walk/build.py
"""
import json, math
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ATLAS = Image.open(ROOT / "src/art/millbrook/hero.png").convert("RGBA")
DOC = json.loads((ROOT / "src/art/millbrook/hero.json").read_text())["frames"]

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)
OUT = rgb("#1f1a19")
# near limb is lit, far limb a step darker, so alternation reads
LEG = {"near": (rgb("#885137"), rgb("#69402c")), "far": (rgb("#5a352d"), rgb("#3f2923"))}
BOOT = {"near": (rgb("#995d39"), rgb("#71452e")), "far": (rgb("#69402c"), rgb("#4a3028"))}
SLEEVE = {"near": (rgb("#f3dec0"), rgb("#d9c6ac")), "far": (rgb("#bfa589"), rgb("#877965"))}
SKIN = {"near": (rgb("#fdcfa2"), rgb("#c5815d")), "far": (rgb("#c5815d"), rgb("#885137"))}
TUNIC = [rgb("#545637"), rgb("#646441"), rgb("#5c5d3b"), rgb("#46472e")]

FOOT_ROW = 45          # lowest coloured row; the outline lands on 46, the feet row in standards.json
HIP_Y, SHOULDER_Y = 37, 27
CUT_Y = 38             # idle pixels above this row are kept (head, torso, belt, hem)

def frame(fid):
    b = DOC[fid]
    return ATLAS.crop((b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]))

def is_arm(p):
    r, g, b, a = p
    if not a: return False
    cream = r > 165 and g > 135 and b > 105          # sleeve
    skin = r > 150 and g > 90 and r - b > 40         # hand
    return cream or skin

def torso(d):
    """Idle upper body without the hanging arm: arm pixels below the shoulder are repainted as tunic."""
    im = frame(f"hero_{d}_idle"); px = im.load()
    for y in range(CUT_Y, 48):
        for x in range(32): px[x, y] = (0, 0, 0, 0)
    for y in range(SHOULDER_Y, CUT_Y):
        for x in range(32):
            if is_arm(px[x, y]) and 9 <= x <= 22:
                px[x, y] = TUNIC[(y // 3 + (x > 15)) % 4]
    return im

def capsule(cells, a, b, radius, colours):
    """Fill the dots within `radius` of segment a-b; the trailing side takes the shade colour."""
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy or 1
    for y in range(int(min(ay, by) - 3), int(max(ay, by) + 4)):
        for x in range(int(min(ax, bx) - 3), int(max(ax, bx) + 4)):
            cx, cy = x + .5, y + .5
            t = max(0, min(1, ((cx - ax) * dx + (cy - ay) * dy) / L))
            ox, oy = cx - (ax + t * dx), cy - (ay + t * dy)
            if ox * ox + oy * oy <= radius * radius:
                cells[(x, y)] = colours[1 if ox < -0.45 else 0]

def outlined(img, cells):
    """Stamp a limb with a one-dot dark outline."""
    px = img.load()
    for (x, y) in cells:
        for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
            if (nx, ny) not in cells and 0 <= nx < 32 and 0 <= ny < 48: px[nx, ny] = OUT
    for (x, y), c in cells.items():
        if 0 <= x < 32 and 0 <= y < 48: px[x, y] = c

def leg(img, side, hip, foot_x, lift, face, pitch):
    ankle = (foot_x, FOOT_ROW - 1.2 - lift)
    thigh = shin = 4.4
    dx, dy = ankle[0] - hip[0], ankle[1] - hip[1]
    d = min(math.hypot(dx, dy), thigh + shin - .01) or .01
    a = (thigh**2 - shin**2 + d*d) / (2*d); h = math.sqrt(max(thigh**2 - a*a, 0))
    mx, my = hip[0] + a*dx/d, hip[1] + a*dy/d
    knee = max(((mx - h*dy/d, my + h*dx/d), (mx + h*dy/d, my - h*dx/d)), key=lambda k: k[0]*face)
    cells = {}
    capsule(cells, hip, knee, 1.55, LEG[side])
    capsule(cells, knee, ankle, 1.45, LEG[side])
    # boot: heel to toe, rotated a little (pitch > 0 raises the toe)
    c, s = math.cos(pitch), math.sin(pitch)
    heel = (ankle[0] - face*.8, ankle[1] + .5)
    toe = (ankle[0] + face*2.2*c, ankle[1] + .7 - 2.2*s)
    capsule(cells, heel, toe, 1.25, BOOT[side])
    cells = {(x, y): v for (x, y), v in cells.items() if y <= FOOT_ROW}
    outlined(img, cells)

def arm(img, side, shoulder, angle, face):
    """angle > 0 swings the hand forward."""
    elbow = (shoulder[0] + face*3.6*math.sin(angle), shoulder[1] + 3.6*math.cos(angle))
    a2 = angle * 1.35 + .22
    wrist = (elbow[0] + face*3.0*math.sin(a2), elbow[1] + 3.0*math.cos(a2))
    cells = {}
    capsule(cells, shoulder, elbow, 1.35, SLEEVE[side])
    mid = (shoulder[0]*.6 + elbow[0]*.4, shoulder[1]*.6 + elbow[1]*.4)
    capsule(cells, shoulder, mid, 1.45, (TUNIC[1], TUNIC[3]))      # the tunic's short sleeve over the shirt
    capsule(cells, elbow, wrist, 1.15, SLEEVE[side])
    capsule(cells, (wrist[0], wrist[1] + .9), (wrist[0] + face*.3, wrist[1] + 1.1), 1.05, SKIN[side])
    outlined(img, cells)

def foot_path(p, stride, high):
    """Stance for the first half (the foot slides back at constant speed), swing for the second."""
    p %= 1
    if p < .5:
        u = p / .5
        return stride * (1 - 2*u), 0.0, (0.25 if u < .2 else -0.0)
    u = (p - .5) / .5
    return stride * (-1 + 2*(u*u*(3 - 2*u))), high * math.sin(math.pi * u), (-0.5 + 0.9*u)

def side_frame(d, p, stride=4.9, high=2.8):
    face = 1 if d == "e" else -1
    bob = 1 if abs((p % .5) - 0) < .13 or abs((p % .5) - .5) < .13 else 0     # low at contact, up at passing
    img = Image.new("RGBA", (32, 48))
    cx = 16.0
    nx, nl, npitch = foot_path(p, stride, high)
    fx, fl, fpitch = foot_path(p + .5, stride, high)
    swing = -nx / stride * 0.55                   # near arm opposes near leg
    arm(img, "far", (cx + face*1.0, SHOULDER_Y + bob), -swing, face)
    leg(img, "far", (cx + face*.2, HIP_Y + bob), cx + face*fx - face*.3, fl, face, fpitch)
    leg(img, "near", (cx - face*.2, HIP_Y + bob), cx + face*nx - face*.3, nl, face, npitch)
    img.alpha_composite(torso(d).crop((0, 0, 32, 48 - bob)), (0, bob))
    arm(img, "near", (cx - face*.3, SHOULDER_Y + bob), swing, face)
    return img

def front_frames(d):
    """Eight frames for s/n from the three approved poses: contacts are approved, passing poses are derived."""
    idle, a, b = (frame(f"hero_{d}_{n}") for n in ("idle", "stepA", "stepB"))
    def bobbed(im, up):
        out = im.copy()
        if up:                                   # raise head and torso one row, feet stay put
            top = im.crop((0, 1, 32, CUT_Y)); out.paste((0, 0, 0, 0), (0, 0, 32, CUT_Y - 1)); out.paste(top, (0, 0))
        return out
    def lifted(half):
        """Idle with one leg raised one row (the swing leg of the passing pose)."""
        out = idle.copy()
        x0, x1 = (0, 16) if half == "l" else (16, 32)
        region = idle.crop((x0, 39, x1, 48)); out.paste((0, 0, 0, 0), (x0, 39, x1, 48)); out.alpha_composite(region, (x0, 38))
        return bobbed(out, True)
    return [a, bobbed(a, True), lifted("l"), bobbed(idle, True), b, bobbed(b, True), lifted("r"), bobbed(idle, True)]

def main():
    out = HERE / "frames"
    for d in "swen":
        three = ([side_frame(d, 0.0), frame(f"hero_{d}_idle"), side_frame(d, 0.5)] if d in "we"
                 else [frame(f"hero_{d}_{n}") for n in ("stepA", "idle", "stepB")])
        eight = [side_frame(d, i/8) for i in range(8)] if d in "we" else front_frames(d)
        for name, frames, labels in (("three", three, ("stepA", "idle", "stepB")), ("eight", eight, range(8))):
            (out / name).mkdir(parents=True, exist_ok=True)
            for lab, im in zip(labels, frames):
                im.save(out / name / f"hero_{d}_{lab}.png")
        (out / "current").mkdir(parents=True, exist_ok=True)
        for n in ("stepA", "idle", "stepB"): frame(f"hero_{d}_{n}").save(out / "current" / f"hero_{d}_{n}.png")

if __name__ == "__main__":
    main()
