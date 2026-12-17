# Builds dist/ai-off-switch-<version>.zip from extension/ for the Chrome Web Store
# and Microsoft Edge Add-ons. Only extension/ is packed: no tests, scripts or dev tools.
# Zip entries use forward slashes. (Windows PowerShell 5.1's Compress-Archive writes
# backslashes, which other tools can read as part of the file name.)
# Paths with a part starting with "_" are skipped: Chrome reserves them, and writes
# _metadata/ into the folder whenever it is loaded unpacked.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ext = Join-Path $root 'extension'
$version = (Get-Content -Raw -LiteralPath (Join-Path $ext 'manifest.json') | ConvertFrom-Json).version
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $dist | Out-Null
$dest = Join-Path $dist "ai-off-switch-$version.zip"
if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$base = (Resolve-Path -LiteralPath $ext).Path.TrimEnd('\') + '\'
$zip = [System.IO.Compression.ZipFile]::Open($dest, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  Get-ChildItem -LiteralPath $ext -Recurse -File | ForEach-Object {
    $entry = $_.FullName.Substring($base.Length).Replace('\', '/')
    if ($entry -split '/' | Where-Object { $_.StartsWith('_') }) { return }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entry, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally {
  $zip.Dispose()
}
Write-Output "Wrote $dest"
