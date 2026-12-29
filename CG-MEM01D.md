# CG–MEM01D — Rosewater dialogue & return polish
A small integration pass over CG–MEM01C.

## Shared dialogue treatment
All normal conversations and thoughts use the shared #speech surface. The design matches the storyboard's unframed translucent plum rectangle, small tracked pale-pink serif speaker name, and ivory literary serif line. The original choices, keyboard navigation, click controls, type-in and dialogue audio remain. Color-animated borders and glows are removed from this shared surface only. The original typography options remain in settings, with Rosewater serif set as the new default (including old preferences on first use). Special interaction holograms and minigame panels are not dialogue boxes and retain their styles.

## First return
The entire glass flower, including stand, remains invisible in the world until the visit history records Freeride Pier. No sparkle or inspection prompt appears before then. The existing readiness rules and encounter remain unchanged. The ordinary story records visits on entering the room; the flower shortcut no longer fabricates a visit. The default architectural preview simulates a return as before. The new before-park preview uses its own save key and the Skatepark preview shortcut records a real room visit. Existing custom furniture and other gameplay are preserved.

## Radio
All ten original owner-supplied EchoDDT MP3 assets are present. The file:// loader previously expected assets/local-audio-echo.js, absent from the distributed build. The new local transport plays the actual bundled MP3 files through a native audio element. It preserves shuffled cycles, one track at a time, no aquarium ident, music/master controls, station switching, hidden-tab and out-of-park pause, missing-file skip, and gesture retry if autoplay is denied. The hosted Web Audio transport is unchanged. Prompt selection also updates the listener immediately.

## Test instructions
Extract and open START-HERE.html. Choose Test before the skatepark, New Game, Flower shelf. The shelf is empty. Select Skatepark and then Flower shelf; Rosewater is present and inspectable. Main-story progress is unaffected. At the park use the Signalwave CRT hologram ("Play EchoDDT?") and Yes; on a blocked audio play, click or press a key with game audio enabled. Use the hologram again to return to Asphalt Aquarium FM.

Back up the game and apply the patch over CG-MEM01C, or extract the full archive. Browser localStorage may depend on the file path, so keeping the same folder preserves existing cards more reliably.

## Validation
- Existing integrated navigation, recognition and save tests passed.
- Actual software scene rendered in the same camera before/after visit.
- All 10 original MP3s present and their audio streams independently probed/decoded with ffmpeg.
- Existing Web Audio transport regression passed; offline native media test double exercises track shuffle, control flow, pause, mute, restore, missing track and blocked autoplay.
- No live browser/audio-device test was possible in this environment. The native transport follows standard HTML audio behavior; browser/device audition is still required.
