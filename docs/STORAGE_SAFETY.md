# Save-storage safety (owner-authorised correction, D37)

## Defects reproduced before the change
1. Browser storage full at startup: the write probe failed, so the game switched to **empty** memory and every existing save looked gone.
2. An autosave that failed during play (quota, storage revoked) was swallowed silently.
3. With no storage at all, only the title line and the prototype entry said so: New life, the opening test and Continue did not, and a manual
   save or import reported plain success.

## Acceptance criteria
- With no usable storage at startup, a notice says that progress is held in memory only and **closing or reloading the page may lose it**. The
  life stays playable.
- The same notice appears when writing fails after startup (quota, revoked storage). Nothing reports success for a save that did not reach the
  browser: autosave, save to a slot, import.
- Existing saves stay readable when only writing fails. A failed manual save or import leaves that slot exactly as it was.
- A failed autosave keeps the newest moment in memory, so Continue, Saved lives and export give the current life for as long as the page is open.
- The notice offers the existing text export of the current life. It interrupts once per page load for each kind of problem; after that a small
  "Not saved" marker remains, which reopens it. It is never a timed message only.
- When writing works again, what was held is written, the marker goes and the game says so once.
- Readable and tappable in portrait and landscape, without covering the world controls.
- A refused manual save or import reports its own failure and does not by itself claim that current play is unsaved (the next autosave says so
  if it is).
- A life that ends while the browser refuses writes keeps its last saved autosave until the Legacy it earned is stored.
- A stored value that could never be read is not written over.
- Save version stays 12; stored keys and formats are unchanged.

## Not covered
Browser eviction of stored data after the fact, two tabs writing the same slot, and interface settings (control layout, text size), which
still fail quietly: they are not progress. A real private-browsing or full-storage iPhone has not been tried (failures are injected in Chromium).
