# CG–MEM01C — The Recognition of Beauty
Coonglove & Glass · Rosewater encounter

## Performance
1. Notice — Fiji turns and, when there is safe room, steps up to 0.4 m toward Rosewater. An automatic 2.65 s quiet prelude can be advanced or dismissed early.
2. Wonder — small upward gaze, blink, brow and head tilt. "Wait... was that there earlier?"
3. Recognition — breath and movement settle, a small left-hand lift, close portrait. "How did I just walk past this?" The object’s origin is not disclosed.
4. Appreciation — after the existing rotatable inspection, Fiji smiles, lets her arm relax, and leaves the flower on the shelf. No flashback, memory unlock, sentimental meter, pickup, or forced revelation.

The exact selected Rosewater parameter record and foundry inspector are preserved. Original ambience is used; the scene itself is deliberately voiced only as text.

## Player behavior
E or click on the pink glass flower after visiting Freeride. Advance with E/Space/Enter or the visible button. Escape/close cancels, returning control to the player. The prelude advances on its own. In reduced-motion mode there is no automatic step, no blink or camera easing, and the initial silence is skipped. First inspection records the existing Rosewater journal entry, first complete encounter records a separate boolean in the save card. Older saves that had already inspected the flower use a familiarity variation. Completed encounters can be replayed from the inspector's Remember this moment button, without duplicating history.

## Clearance correction
The old preview coordinate could land in the bed footprint. In fresh default layouts the bed moves 0.9 m away from the built-in shelf to create a walkway, keeping orientation and all other furniture. Existing valid custom layouts are preserved. The shortcut dynamically searches for safe approaches using the actual residence support test and refuses if no free point is available. Interaction radius is 2.50 m. Scripted movement uses normal collision checks; no wall or furniture clipping is intended.

## Installation
Extract the complete archive and open START-HERE.html. Alternatively merge the patch into an existing CG-MEM01B folder (back it up first). Existing preview and main story memory keys are unchanged; browser file-path storage may not carry over if the folder is moved. Use Load Memory to keep your existing garden and layout.

## Verification
Node deterministic regression: roof, stairs, navigation, swimming, stereo, garden, save migration, collision-safe shelf reach, timeline stages, cancel and save marker. Preview storyboard and film are actual engine software renders of the scripted poses, with illustrative captions, not a full live browser recording. Browser end-to-end test still needed. Existing software renderer can show painter-sort artifacts on close overlapping geometry.
