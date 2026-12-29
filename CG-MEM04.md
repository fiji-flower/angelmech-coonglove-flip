# CG–MEM04 // An Ordinary Evening
## The architecture of intimacy — a playable domestic interlude

*Not everything that feels familiar needs to become a memory tonight.*

Rosewater is the emotional turning point, not a key that unlocks another mystery. After its discovery, Fiji may simply spend time in the place she calls home. The story leaves enough quiet space for her and the player to make new memories without having to explain the old ones.

### Optional moments
- Listening corner — sit on the sofa, with the actual bedroom cassette welcome but not required. Her first thought changes if the cassette is playing.
- Ocean balcony — sit on the existing bench facing the quiet cove and ocean.
- Moonpool — linger on the dry walkway and watch the existing water illumination and living garden.
- Bedside — rest on the edge of the bed. An optional “Leave the evening here” records a small journal entry and returns to exploration, not a date or time advance.

The first visit to each place offers a short thought; Continue settles into an indefinite resting view. Later visits do not repeat the thought. No required order, achievement, score, reward, or memory explanation. The house and interactions remain available. E/Escape or the small exit button resumes walking. Closing the evening is not a prerequisite for anything else.

### Implementation
The normal story enables these interactions only after the first skatepark visit and completed Rosewater discovery. The existing flower gate is untouched. A separate evening preview memory card starts after discovery so the sequence can be tested without changing main progress. The bedroom layout is read from the existing customizable furniture data; the sofa and bed interaction points follow rotation and placement. Safe approaches are checked against the existing walkable geometry. Posing is cosmetic: the actual player position stays on the legal approach, so leaving never spawns Fiji through furniture or in the pool. Reduced motion avoids the pose transition/blink motion.

No new music, art asset, dialogue revelation, or day/night state is imposed. The existing cassette library, EchoDDT transport, greenhouse plants, pool lighting, sliding doors, balcony and stairs remain in place. Original audio files are preserved as supplied.

### Testing and use
Extract and open START-HERE.html, select Begin an ordinary evening, then New Game or Load Memory. Preview buttons move to the four locations for fast testing. Use E, or Q then E if another nearby object is selected. For the original story use the original story link and continue your own save. Back up your existing folder before merging the patch over CG–MEM01D. Keeping the existing file path may help preserve browser-local save cards. 

Tests cover the gate, four anchor locations, saved custom layout/rotation, legal approach and support, cosmetic pose without state-position mutation, persistence, deduplication, closing, and reset. All JavaScript parses. The four scenes were rendered with the game's actual software 3D renderer; the comparison image adds dialogue captions for preview. Live browser keyboard/audio-device testing was not possible here, so the interactive UI and audio still need a quick playtest on your computer.
