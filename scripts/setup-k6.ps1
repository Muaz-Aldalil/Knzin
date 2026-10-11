$targetDir = "d:\Work Projects\Knzin Project\tools\k6"
if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}
$zipFile = Join-Path $targetDir "k6.zip"
$downloadUrl = "https://github.com/grafana/k6/releases/download/v2.3.0/k6-v2.3.0-windows-amd64.zip"

Write-Host "Downloading k6 via curl from $downloadUrl..."
curl.exe -L -o $zipFile $downloadUrl

if (-not (Test-Path $zipFile)) {
    Write-Error "Download failed: k6.zip was not created."
    exit 1
}

Write-Host "Extracting archive..."
Expand-Archive -Path $zipFile -DestinationPath $targetDir -Force

$extractedExe = Get-ChildItem -Path $targetDir -Recurse -Filter "k6.exe" | Select-Object -First 1
if ($extractedExe -and ($extractedExe.DirectoryName -ne $targetDir)) {
    Move-Item $extractedExe.FullName (Join-Path $targetDir "k6.exe") -Force
}

if (Test-Path $zipFile) {
    Remove-Item $zipFile -Force
}

$k6Bin = Join-Path $targetDir "k6.exe"
if (Test-Path $k6Bin) {
    Write-Host "k6 installed successfully at $k6Bin"
    & $k6Bin version
} else {
    Write-Error "Failed to locate k6.exe after extraction"
    exit 1
}
