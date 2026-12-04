# Dev tool: renders scripts/draw-faces.html in headless Edge and saves each drawn face to public/faces.
$repo = Split-Path $PSScriptRoot -Parent
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$page = "file:///" + ((Join-Path $PSScriptRoot "draw-faces.html") -replace "\\", "/")
$profile = Join-Path $env:TEMP "edge-draw-faces"
$dom = & $edge --headless=new --disable-gpu "--user-data-dir=$profile" --virtual-time-budget=5000 --dump-dom $page 2>$null | Out-String
if ($dom -notmatch '<pre id="out">(.+?)</pre>') { throw "draw-faces.html produced no output" }
$faces = [System.Net.WebUtility]::HtmlDecode($Matches[1]) | ConvertFrom-Json
foreach ($face in $faces.PSObject.Properties) {
  $dest = Join-Path $repo "public\faces\$($face.Name).png"
  [System.IO.File]::WriteAllBytes($dest, [Convert]::FromBase64String(($face.Value -split ",")[1]))
  "$dest"
}
