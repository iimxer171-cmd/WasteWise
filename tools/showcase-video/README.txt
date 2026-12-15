Showcase video tools. Offline, nothing to install: they use the bundled Node.js and Microsoft Edge.
docs\WasteWise_Showcase_Edited.mp4 = 1920x1080, 60 fps, 3D edit with music. docs\WasteWise_Showcase.mp4 = the plain first version.

1. Start a copy of WasteWise on port 4100 with a COPY of the database (copy wastewise.db, wastewise.db-wal and
   wastewise.db-shm together; set DATABASE_FILE, PORT=4100, LLM_URL=http://127.0.0.1:8090, SAVE_TRAINING_PHOTOS=false).
2. node record-vt.mjs C:\temp\take
   Records the walkthrough at exactly 60 fps, 1920x1080: Edge's clock is paused and advanced 1/60 s per screenshot,
   so it is smooth however busy the computer is (about 12 minutes). AI waits are cut out.
3. Music: the editor reads a 16-bit WAV (convert the song in Edge; for an MP3 with a broken tag run fixmp3.cjs first).
4. (current edit: edit3.mjs + editor3.html, the organized section/mockup style; same commands as below with edit3.mjs.
    Section text and callouts: SECTION and CALLOUTS at the top of the editor3 part of editor3.html)
   node edit.mjs C:\temp\take song.wav preview C:\temp\stills.jpg 3,36,84   still frames to check the edit
   node edit.mjs C:\temp\take song.wav audio C:\temp\music.mp4              music track with fades (real time, ~2 min)
   node edit.mjs C:\temp\take song.wav video60 C:\temp\video60              60 fps H.264 render, frame by frame (~1 min)
5. node mux.cjs C:\temp\video60 C:\temp\music.mp4 0.25 ..\..\docs\WasteWise_Showcase_Edited.mp4

Zoom-ins: punches.json (scene, moment, zoom, centre). Caption wording: COPY in editor2.html.
Scenes: bottom of record-vt.mjs. Titles, transitions, zoom-ins: editor.html and the "punches" in edit.mjs.
Older tools (real-time capture, 720p): record.mjs, encode.mjs, remux.cjs, remux2.cjs.
