WasteWise Phase 2 documents — how to rebuild them
=================================================
These scripts produced docs/phase2 (SRS, test cases, poster, diagrams). They need internet only once, to install docx.

  Diagrams:   java -Djava.util.Arrays.useLegacyMergeSort=true -jar plantuml.jar -tpng -charset UTF-8 diag\*.puml
              (PlantUML 1.2024.8, runs on Java 10+; the PNGs go next to the .puml files)
  Word files: npm install            (installs docx 9)
              node srs.js WasteWise_SRS.docx
              node tests.js WasteWise_Test_Cases.docx
              The scripts read images from .\img (copy docs\phase2\poster\img) and .\diag.
  PDF:        powershell -File finalize.ps1 -Docx <full path>.docx -Pdf <full path>.pdf
              (opens the file in Word, updates the table of contents, saves, exports the PDF)
  Poster:     open poster.html in Edge → Print → Save as PDF (it is sized A1: 594 x 841 mm),
              or: msedge --headless=new --no-pdf-header-footer --print-to-pdf=poster.pdf poster.html
  Check:      python sheets.py <file>.pdf <prefix>   (contact sheets of every page; needs pypdfium2 + Pillow)
