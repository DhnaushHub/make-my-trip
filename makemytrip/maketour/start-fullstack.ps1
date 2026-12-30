$ErrorActionPreference = "Stop"

Push-Location $PSScriptRoot
try {
    npm run dev:fullstack
    if ($LASTEXITCODE -ne 0) {
        throw "Full-stack dev servers exited with code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}
