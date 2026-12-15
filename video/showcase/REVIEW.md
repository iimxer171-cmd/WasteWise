# Review: WasteWise feature tour

## Creative calls
- A feature tour, as asked (no story device). The three storylines in ../STORYLINES.md were not built.
- Two worlds only: the real site full frame (never tilted, never inset) and the brand gradient (#5ef08a -> #2fd8e6,
  from the logo) for one chapter line per feature; the end card on the logo's dark green #062a1c.
- Camera: one push per beat to the control the cursor is about to use (1.5-1.9x), holding while the site reacts.
- Seven seams, six kinds, each caused by something on screen: iris from "Start Scanning", zoom through the Dashboard
  menu pill, whip, colour flood, zoom through the chat button, blur swap, carry onto the end ground.
- Music: NUMBER.mp3 from 9.25 s so its drop lands on the first chapter card (film 4.0 s).

## Measured
- `hyperframes check`: 0 errors, 0 warnings after fixes (line holds lengthened to 0.5 s + 0.3 s a word, accent contrast
  fixed with an ink-on-white highlight, media timing marked local, leaf-draw dot fixed, fromTo baselines).
- Review sheets: beats, 7 seams and phone width viewed; re-snapshotted every frame that changed.

## Fixed in review
- t~24 s, dashboard push cropped the heading -> framing (640, 440).
- t~45.6 s, leaderboard push cropped the heading -> framing (880, 520).
- Chapter lines 112 -> 150 px so the words fill most of the width.
- Growing-window entrance showed the small window over the title the whole card -> hidden until the title leaves.

## Not checked by anyone
- The sound was measured (it is present, fades in/out), not heard.
- The live preview link could not start on this machine (EXDEV rename error in the preview cache).

## Weakest shot and next step
- The leaderboard beat (39-44 s) is a single slow push; with more time, punch in on the #1 card's points.
- No click sounds: no free sound-effect source was set up; the clicks are carried by the music alone.

## Kept on purpose
- Two-line chapter lines where a 6-word line would overflow at 150 px ("Snap any bottle, can or box").

## v2: 3D and motion graphics (after "add more motion graphics and 3d")
- 3D intro: "WasteWise" in extruded letters flipping up, the real site on a 3D laptop (CSS 3D, the recording plays on
  its screen), the laptop turns to camera and the camera dives into the screen, continuing as the full-frame site.
- Chapter titles: extruded words flipping up in 3D, and each feature's own lucide icon from the site as a solid
  3D object turning beside them.
- 3D result cards lifted out of the screen with real values: +5 points, 7.08 kWh (counting up), WW-EFFF30, #1.
- 3D ring of the real pages ("All of WasteWise, on one laptop") and a 3D logo tile on the end card.
- Footage pixels untouched (UI Fidelity: no colour grade on screen recordings); quality comes from framing and graphics.
- Deliberate departure from the HyperFrames default "never tilt product UI": the person asked for 3D. The tilt is
  limited to the laptop intro and the page ring; every demo shot stays flat and readable.
- Tried and removed: the library's 3D device block (static screen images only) and image carousel (cards too small).
- Check: 0 errors, 0 warnings. Fixed in review: wordmark wrapping, an id clash that mirrored the ring scene,
  a window covering a title, the empty first frame.
