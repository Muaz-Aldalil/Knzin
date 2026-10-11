param (
    [ValidateSet('smoke', 'load', 'stress', 'browser', 'race')]
    [string]$Test = 'smoke'
)

$k6Bin = "d:\Work Projects\Knzin Project\tools\k6\k6.exe"
if (-not (Test-Path $k6Bin)) {
    Write-Error "k6.exe not found at $k6Bin. Run scripts/setup-k6.ps1 first."
    exit 1
}

$testScript = switch ($Test) {
    'smoke'   { "d:\Work Projects\Knzin Project\tests\k6\api-smoke.js" }
    'load'    { "d:\Work Projects\Knzin Project\tests\k6\api-load.js" }
    'stress'  { "d:\Work Projects\Knzin Project\tests\k6\api-stress.js" }
    'browser' { "d:\Work Projects\Knzin Project\tests\k6\browser-journey.js" }
    'race'    { "d:\Work Projects\Knzin Project\tests\k6\race-concurrency.js" }
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Running KNZiN k6 Test Suite: [$Test]" -ForegroundColor Cyan
Write-Host "Target script: $testScript" -ForegroundColor Gray
Write-Host "==========================================" -ForegroundColor Cyan

# Set browser paths and flags for k6 browser testing
$env:K6_BROWSER_HEADLESS = "true"
if (Test-Path "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe") {
    $env:K6_BROWSER_EXECUTABLE_PATH = "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
} elseif (Test-Path "C:\Program Files\Google\Chrome\Application\chrome.exe") {
    $env:K6_BROWSER_EXECUTABLE_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
}

& $k6Bin run $testScript
