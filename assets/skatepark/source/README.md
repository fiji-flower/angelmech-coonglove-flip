# PIRATE FREQUENCY FM ⟡ The Aquarium After Dark
PFL-001-AD01 / nocturnal sister track to Glass Roller.

## Musical design
72 bars · 120 BPM · 54% swing · half-time pulse at 60 perceived BPM in selected sections.
144 seconds, 32 kHz stereo WAV, 16-bit PCM. The original selected PFL-001 patch and engine are copied verbatim; this is a distinct composition with arrangement-specific automation and new sound generators.

| Time | Section | Harmonic and acoustic direction |
|---|---|---|
| 0:00 | Bioluminescent entrance | Slow choir, scattered glass and pressure harmonics; drums gradually surface |
| 0:16 | Low-tide pulse | Original lab synth voices in a nocturnal half-time pocket |
| 0:32 | Glass Roller, submerged | Recognizable approved groove, attenuated and filtered, with new atmospheric layers |
| 0:48 | The drowned arcade | Fmaj9–Eø7–Am9–G13; warm keys, glass and a beatless pocket |
| 1:04 | Pressure chamber | Half-time kick, deep bass and ascending glass responses |
| 1:20 | Luminous shoal | Return to original chord progression; new glass melody over the roller beat |
| 1:36 | Descent into blue | Second sparse harmonic breakdown |
| 1:52 | Midnight coast | Half-time return with answering melodies |
| 2:08 | Last light beneath the pier | Gradual withdrawal and a soft tail |

The nocturnal progression is Dm11 → B-flat major 9 sharp 11 → Gm9 → A7 flat 9. The original Dm9 → G13 → Cmaj9 → A7 sharp 5 returns in the submerged/flow sections.

## Texture design
- Abyssal Choir: detuned additive fundamentals, soft onset and slow releases; chord-following pads.
- Nacre Bubbles: short pitched FM-like chirps and quiet stereo droplets.
- Hydrophone Wash: shaded seeded synthetic noise with slow amplitude swells. No actual coastal recordings were used.
- Pressure Bed: low root-related sine harmonics beneath the existing bass.
- Reflection chamber: damped stereo comb/all-pass network, 3.5-second nominal decay, staggered 31/41 ms predelay, cross-channel rhythmic echoes.

## Rebuild
Requires Node.js only. All source samples are synthesized in memory; no external dependencies or network requests.
    node render-after-dark.cjs ./output

The JSON includes arrangement-specific per-bar channel envelopes, time ranges, progression names, selected patch, mix/texture metrics and reverb settings. No lab or AngelMech game source was edited. This is an arranged listening master with a soft ending, not a verified seamless gameplay loop; the original Glass Roller files remain unchanged.
