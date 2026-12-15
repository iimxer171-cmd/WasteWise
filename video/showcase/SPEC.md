# WasteWise feature tour: spec

GOAL:    the viewer sees every main feature of the real WasteWise site working, one after another, and remembers
         "scan waste, earn points, spend them, all offline".
OUTPUT:  HyperFrames, 1920 x 1080, 60 fps (the source recording is 60 fps), MP4.
TIME:    69.0 s x 60 = 4140 frames. Music NUMBER.mp3 from song 9.25 s, so its drop (song 13.25 s) lands on the
         first chapter card at film 4.0 s. 145 BPM: beat 0.414 s = 24.8 frames, bar 1.655 s. Chapter cards and
         cuts sit on bar lines counted from 4.0 s where the footage allows.

LOOK:    Two worlds, both the brand's own colours (from the logo, frontend/public/favicon.svg):
         - CARD world: flat gradient #5ef08a -> #2fd8e6 at 135 deg, no texture. Ink #062a1c. One accent word per
           line in #ffffff. Bricolage Grotesque 800, 112 px (10.4% of height), tracking -0.035em, line-height 1.0,
           left-aligned at x 150, vertically centred. Max 6 words, one line (two only if it would overflow).
         - PRODUCT world: the real recording, full frame (1920 x 1080), never tilted, never inset in a void.
         - END world: ground #062a1c, the real logo tile (gradient leaf), wordmark Bricolage 800 120 px #eafff2,
           tagline Bricolage 600 44 px #5ef08a, line Manrope 500 30 px #a7f3c8.
         No glow, no particles, no grain, no vignette, no shadows on UI.
OBJECTS: the real WasteWise pages: home hero, Scan (Fury bottle, "The vision AI read this as plastic", confirmed
         result, +5), Dashboard (stat cards, "What you actually saved"), Rewards (Free Coffee Redeem, toast,
         My rewards codes), Leaderboard (podium), AI helper (question, answer), Help Center (search, topics); the logo.
MOTION:  camera (wrapper scale/x/y): moves 0.5 s power2.inOut, arrivals 0.6 s power3.out; punch-ins 1.5-1.9x,
         arriving on the control before the cursor clicks it, then holding while the UI acts; pull-backs 0.6 s
         power2.inOut. Card words: blur 8 px -> 0 + opacity 0 -> 1 in 0.14 s, 0.07 s apart, no translate; exit
         blur-out 0.15 s, 0.04 s apart. Render-time motion blur on (data-motion-blur="on").
         Transitions (7 seams, 6 kinds, each caused by something on screen):
           open -> scan: iris from the "Start Scanning" button (180, 951), 0.38 s power3.in
           scan -> dashboard: zoom through the Dashboard menu pill (789, 50) the cursor clicks, 0.4 s power3.in
           dashboard -> rewards: whip, 0.26 s, horizontal smear
           rewards -> leaderboard: colour flood rising from the bottom, 0.42 s power2.inOut
           leaderboard -> AI helper: zoom through the chat button (1848, 1008) the cursor clicks
           AI helper -> help: blur swap, 0.2 s
           help -> end: carry (the page shrinks 1 -> 0.5 with blur onto the end ground), 0.55 s
         Card -> product entrances vary: growing window (object becomes the world), field slides away, circle,
         blur swap.
SHOTS:   (film s | footage s | move | reads)
         0.00-4.00   | F 0.3-4.3   | push 1.0 -> 1.5 on the hero "Snap. Recycle. Earn." | the product's own tagline
         4.00-5.65   | card        | "Snap any bottle, can or box" ("any" white)
         5.65-7.05   | F 26.95-28.35 | push 1.7 to Upload photo, arriving before the click (F 27.87)
         7.05-11.20  | F 32.45-36.60 | 1.85 on "The vision AI read this as plastic" and the item list
         11.20-15.20 | F 36.60-40.60 | pull 1.3 on the confirmed bottle, push 1.6 to "+5 points earned" / Earned +5
         15.20-16.80 | F 40.60-42.20 | track to the Dashboard pill, zoom through on the click
         16.80-18.45 | card        | "Watch your impact add up" ("impact" white)
         18.45-27.15 | F 42.55-51.25 | 1.55 on the stat cards, pull back on the scroll, 1.5 on "What you actually saved"
         27.15-28.80 | card        | "Spend points on real rewards" ("real" white)
         28.80-35.00 | F 54.40-60.60 | 1.8 on Free Coffee's Redeem (click F 57.27), toast, 1.8 on View (click F 60.62)
         35.00-37.80 | F 61.20-64.00 | iris from View into My rewards, 1.55 on the codes
         37.80-39.45 | card        | "Climb the Cairo leaderboard" ("Cairo" white)
         39.45-43.70 | F 66.20-70.45 | push 1.0 -> 1.4 on the podium
         43.70-44.80 | F 73.90-75.00 | track to the chat button, zoom through on the click (F 74.92)
         44.80-46.45 | card        | "Ask the AI helper anything" ("anything" white)
         46.45-52.05 | F 75.30-80.90 | 1.7 on the chat input while the question is typed and sent
         52.05-56.25 | F 81.30-85.50 | 1.7 on the answer
         56.25-57.90 | card        | "Help is one click away" ("one click" white)
         57.90-63.40 | F 93.10-98.60 | 1.6 on the search, pull back on the scroll to the topics
         63.40-69.00 | end         | logo tile scales in (spring 0.8), leaf draws, wordmark wipes in, tagline, offline line holds 2.5 s
SOUND:   NUMBER.mp3 only (the person's track), fade in 0.6 s, fade out over the last 2.0 s. No synthesised effects.
BANNED:  dark void with small floating UI; tilted or 3D-rotated product UI; glow, neon, particles, grids; numbered
         "01" labels; pill chips; captions over the UI; titles that drift after landing; every scene entering
         the same way; the logo docked in a corner; crossfades between worlds; "Meet", "unlock", "seamless".
QA:      frames 2.0 (hero readable), 4.5 (card), 6.4 (Upload button large), 9.0 (vision line readable at >= 26 px),
         14.0 (+5), 16.7 (zoom-through mid), 20.0 (stat cards), 31.5 (Redeem), 33.8 (View), 36.5 (codes),
         41.5 (podium), 49.5 (typing), 54.0 (answer readable), 59.0 (search), 66.0 (end card), 68.8 (held end card).
