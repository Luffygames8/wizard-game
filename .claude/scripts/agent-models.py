#!/usr/bin/env python3
"""Show which model each subagent ACTUALLY ran on, read from Claude Code's own transcripts (not from the agent's
self-report, which is unreliable). Usage:
    python3 .claude/scripts/agent-models.py              # newest session that used subagents
    python3 .claude/scripts/agent-models.py <session-id> # a specific session
    python3 .claude/scripts/agent-models.py --all        # every session, one line per subagent run
Compare the result with `grep -H '^model:' .claude/agents/*.md`."""
import collections, glob, json, os, sys

root = os.path.expanduser('~/.claude/projects')
dirs = glob.glob(os.path.join(root, '*', '*', 'subagents'))
arg = sys.argv[1] if len(sys.argv) > 1 else None
if arg and arg != '--all':
    dirs = [d for d in dirs if arg in d]
dirs.sort(key=os.path.getmtime, reverse=True)
if not dirs:
    sys.exit('No subagent transcripts found (no subagent has run yet in this Claude Code install).')
for d in (dirs if arg == '--all' else dirs[:1]):
    print(f"session {os.path.basename(os.path.dirname(d))}")
    for meta in sorted(glob.glob(os.path.join(d, '*.meta.json')), key=os.path.getmtime):
        m = json.load(open(meta))
        models = collections.Counter()
        log = meta[:-len('.meta.json')] + '.jsonl'
        if os.path.exists(log):
            for line in open(log):
                try:
                    mm = (json.loads(line).get('message') or {}).get('model')
                except ValueError:
                    continue
                if mm:
                    models[mm] += 1
        shown = ', '.join(f'{k} x{v}' for k, v in models.items()) or m.get('model', 'unknown')
        print(f"  {str(m.get('agentType')):22s} {shown}   ({m.get('description', '')})")
