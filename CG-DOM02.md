# CG–DOM02 — The Art of Inhabiting

Base: AngelMech AM–GEO02 (approved horizon / celestial build). The bedroom, workshop,
greenhouse, landscape, story gates, original music and original locomotion are retained.

## Playtest
Open START-HERE.html and choose **Enter the domestic laboratory**. New Game starts a
separate test card with all five arcade plushies, Moté, a token, pink glass and a
meridian crystal. No prizes or purchases are granted to normal play. Existing memory
cards are migrated without changing furniture or removing collectibles.

- **Arrange room:** open from the residence, pick furniture, use East/west and North/south
  sliders; the actual room updates while moving. Switch between roof cutaway and
  interior camera. Rotation, undo, reset, plan dragging, import/export, collision
  validation and save are retained. Cancel restores the original layout.
- **Carry a plushie:** inventory → Plushies → Hold. Walk up to a bed, shelf or empty floor
  in Coonglove & Glass. E places at the indicated location; Q cycles nearby targets.
  E at a displayed toy picks it back up. Pocket the held toy from the inventory.
  Bed toys follow its furniture transform. Lower/middle shelves have individual slots;
  the top Rosewater shelf is preserved. Reach uses a short stylized transfer, not full
  inverse kinematics or arbitrary physics stacking.
- **Moté:** inspect the owned charm, choose Wear on hip. The spring-damped accessory
  follows Fiji's waist and reacts to speed, turns and riding. Reduced-motion mode
  makes it rest. Held plushies are visually tucked away on rides, during swimming
  and story poses, then return to her hand.
- **Keepsake box:** approach the built-in shelf and open it (E). Store or retrieve
  the token, the jelly ghost's pink glass fragment and the meridian crystal.
  The lid opens, and stored miniatures appear inside. Their identities are retained
  in inventory; no consumption or crafting is implemented. The pink glass remains
  a story keepsake, granted only after the original escort stage.

## Testing
New owned-item, migration, exact-slot, floor, box, accessory, and actual explorer
preview tests: tests/inhabiting.cjs. Existing DOM editor, residence/stair/door/story,
celestial and geography suites pass. Native GLES replay rendered four views without
GL errors. Browser end-to-end playthrough and real-device performance not verified.
The unchanged mobility-unit test harness fails in the base as well because it does
not load NacreSignArt before building the course. No mobility implementation was
changed. Existing saves should still be backed up before replacing a build.

The patch contains changed/new files only and targets AM–GEO02; merge it at that
game's root. The full standalone build is the recommended download.
