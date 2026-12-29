#!/usr/bin/env bash
# Fetch the pinned Agent Sprite Forge (MIT, github.com/0x0funky/agent-sprite-forge) and its Python deps.
# Development tooling only: nothing here is part of the game build. Everything lands in git-ignored folders.
#   bash tools/sprite-forge/setup.sh           install or verify
#   bash tools/sprite-forge/setup.sh --test    also run the upstream tests for the tools we use
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo=https://github.com/0x0funky/agent-sprite-forge
pin=76e432ef1901038731ef4404508fe63ab9468342
up="$here/.upstream"; venv="$here/.venv"
if [ ! -d "$up/.git" ]; then git init -q "$up"; git -C "$up" remote add origin "$repo"; fi
if [ "$(git -C "$up" rev-parse -q --verify HEAD || true)" != "$pin" ]; then
  git -C "$up" fetch -q --depth 1 origin "$pin"; git -C "$up" checkout -q --detach "$pin"
fi
[ -z "$(git -C "$up" status --porcelain)" ] || { echo "error: $up has local changes; remove it and rerun" >&2; exit 1; }
[ -x "$venv/bin/python" ] || python3 -m venv "$venv"
"$venv/bin/python" -m pip install -q --disable-pip-version-check -r "$here/requirements.lock"
if [ "${1:-}" = "--test" ]; then
  (cd "$up" && PYTHONDONTWRITEBYTECODE=1 "$venv/bin/python" -m pytest -q -p no:cacheprovider \
    tests/test_eight_ways.py tests/test_pixelgrid.py tests/test_assemble_frames.py tests/test_sheet_qc.py \
    tests/test_build_animation_clips.py tests/test_pixel_edit.py)
fi
echo "sprite forge ready: $up at $pin"
