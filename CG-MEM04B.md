# CG–MEM04B — Homecoming polish
An integration update to An Ordinary Evening, with no additional narrative progression.

## Return-home audio
The former Coonglove & Glass passage was intentionally distant, but it was much quieter than the Offshore Voices passage (-27.5 dB RMS music and -35.9 dB RMS surf vs -18.8 and -24.5 dB in Offshore Voices). The home mix now crossfades to the original harp-rich Offshore Voices recording as Fiji enters. No new music is added. Ocean wash remains audible indoors and opens up on the balcony, stairs and outdoor section of the infinity pool. The original approach music, glass motif timing, cassette duck and personal volume controls are retained. The skatepark native MP3 station pauses on exit; hosted radio sources stop; the persistent coastal loops keep running. The listener is updated synchronously on room change and remembered before AudioContext creation, so a transition or delayed audio unlock cannot retain a stale station. Muted audio stays muted; a requested enabled output resumes if needed. Incomplete stem loads retain available tracks rather than failing the entire score.

## Automatic sliders
The same persistent hatch access flag unlocks all glass doors. Both exterior entrances, the workshop/stair entrance, both conservatory openings and the balcony gain retracting leaf pairs. The existing pool slider also respects the latch. Sensors open before Fiji reaches the door and retain an open state until she moves away; crossing is blocked while the leaf pair is closed. The two exterior entry/exit portals support walking directly toward the threshold after unlocking, while the existing E prompt remains a fallback. Existing room loading transitions are retained. Neither new story flags nor changed room dimensions.

## Seated camera
Drag/orbit, scroll/zoom, [ and ], F / Face Fiji, R / restore framing. Manual camera orbit targets Fiji's face without rotating her body, changing her saved coordinates or forcing her to stand. The original cinematic view remains default until camera input. Slightly softened brows during resting poses. Her balcony thought now names the Waterchitect Castle.

## Validation
Automated tests: original integrated room movement, locks, balcony and pool, rosewater gates, saved furniture and cards; actual explorer pointer drag, zoom, front view and reset while resting; six slider sensor state transitions, gate and auto-portal direction; recorded score and both radio station transports; local offline EchoDDT transitions to indoor and balcony harp/surf mix, return to park, Aquarium handoff and visibility/mute. Asset pack includes the original recording files. Actual software-rendered front-view frame inspected. No live browser or physical audio-output test was possible here; please audition on your machine with audio enabled.

## Install
Back up the existing CG-MEM04 folder, extract the patch files into its root (the same folder containing index.html), overwrite matching files, and reopen START-HERE.html. This is the best way to retain browser-local progress. Alternatively, extract the full current build. The evening test card uses its previous save key, independently of the story.
