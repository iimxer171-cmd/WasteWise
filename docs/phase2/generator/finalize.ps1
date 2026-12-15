param([string]$Docx, [string]$Pdf)
# Opens a .docx in Word (hidden), updates the table of contents and fields, saves it, and exports a PDF.
# If Word was already running with the user's documents, it is left open; only our document is closed.
$word = New-Object -ComObject Word.Application
$alreadyOpen = $word.Documents.Count
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($Docx, $false, $false)
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Fields.Update() | Out-Null
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }   # again, now that page numbers are final
  $doc.Save()
  $doc.ExportAsFixedFormat($Pdf, 17, $false, 0)   # 17 = PDF, optimise for print
  "pages: " + $doc.ComputeStatistics(2)
  $doc.Close($false)
} finally {
  if ($alreadyOpen -eq 0) { $word.Quit() } else { "Word was already open with $alreadyOpen document(s): left running" }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
