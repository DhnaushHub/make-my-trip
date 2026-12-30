$preferredJdk = "C:\Program Files\Java\jdk-26.0.2"
if (Test-Path -LiteralPath (Join-Path $preferredJdk "bin\java.exe") -PathType Leaf) {
    $env:JAVA_HOME = $preferredJdk
}
Set-Location $PSScriptRoot

$environmentFile = Join-Path $PSScriptRoot ".env"
$allowedEnvironmentVariables = @(
    "MONGODB_URI",
    "MONGODB_DATABASE",
    "MONGODB_AUTO_INDEX_CREATION",
    "JWT_SECRET",
    "JWT_EXPIRATION_MS",
    "CORS_ORIGINS",
    "SERVER_PORT",
    "APP_AUTH_COOKIE_SECURE",
    "PORT",
    "APP_DATA_SEED_ENABLED",
    "APP_SAMPLE_DATA_ENABLED",
    "APP_DEMO_IMPORT_ENABLED",
    "ADMIN_USER_ENABLED",
    "ADMIN_USER_EMAIL",
    "ADMIN_USER_PASSWORD",
    "CAB_PROVIDER_ENABLED",
    "CAB_PROVIDER_NAME",
    "CAB_PROVIDER_BASE_URL",
    "CAB_PROVIDER_API_KEY",
    "FLIGHT_PROVIDER_ENABLED",
    "FLIGHT_PROVIDER_NAME",
    "FLIGHT_PROVIDER_BASE_URL",
    "FLIGHT_PROVIDER_API_KEY",
    "BUS_PROVIDER_ENABLED",
    "BUS_PROVIDER_NAME",
    "BUS_PROVIDER_BASE_URL",
    "BUS_PROVIDER_API_KEY",
    "TRAIN_PROVIDER_ENABLED",
    "TRAIN_PROVIDER_NAME",
    "TRAIN_PROVIDER_BASE_URL",
    "TRAIN_PROVIDER_API_KEY",
    "HOTEL_PROVIDER_ENABLED",
    "HOTEL_PROVIDER_NAME",
    "HOTEL_PROVIDER_BASE_URL",
    "HOTEL_PROVIDER_API_KEY",
    "RATE_LIMIT_DESTINATION_SUGGESTIONS_PER_MINUTE"
)
$variablesLoadedFromFile = @()

if (Test-Path -LiteralPath $environmentFile) {
    foreach ($line in Get-Content -LiteralPath $environmentFile) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$') {
            $name = $Matches[1]
            $value = $Matches[2].Trim()

            if ($allowedEnvironmentVariables -contains $name -and
                -not [string]::IsNullOrWhiteSpace($value) -and
                [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, "Process"))) {
                if ($value.Length -ge 2 -and
                    (($value[0] -eq '"' -and $value[$value.Length - 1] -eq '"') -or
                     ($value[0] -eq "'" -and $value[$value.Length - 1] -eq "'"))) {
                    $value = $value.Substring(1, $value.Length - 2)
                }

                Set-Item -Path "Env:\$name" -Value $value
                $variablesLoadedFromFile += $name
            }
        }
    }
}

$mongoUriWasSet = -not [string]::IsNullOrWhiteSpace($env:MONGODB_URI)
$jwtSecretWasSet = -not [string]::IsNullOrWhiteSpace($env:JWT_SECRET)
$seedSettingWasSet = -not [string]::IsNullOrWhiteSpace($env:APP_DATA_SEED_ENABLED)
$sampleDataSettingWasSet = -not [string]::IsNullOrWhiteSpace($env:APP_SAMPLE_DATA_ENABLED)

$serverPort = 8080
if (-not [string]::IsNullOrWhiteSpace($env:SERVER_PORT)) {
    $parsedPort = 0
    if (-not [int]::TryParse($env:SERVER_PORT, [ref]$parsedPort) -or $parsedPort -lt 1 -or $parsedPort -gt 65535) {
        throw "SERVER_PORT must be a valid TCP port between 1 and 65535."
    }
    $serverPort = $parsedPort
}

$existingListener = Get-NetTCPConnection -LocalPort $serverPort -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1
$portIsListening = $null -ne $existingListener
if (-not $portIsListening) {
    $tcpClient = [System.Net.Sockets.TcpClient]::new()
    try {
        $tcpClient.Connect("localhost", $serverPort)
        $portIsListening = $tcpClient.Connected
    }
    catch {
        $portIsListening = $false
    }
    finally {
        $tcpClient.Dispose()
    }
}

if ($portIsListening) {
    if ($env:ADMIN_BOOTSTRAP_REQUESTED -eq "true") {
        throw "Stop the running backend before using create-admin.bat to bootstrap an admin account."
    }
    $healthUri = "http://localhost:$serverPort/api/health"
    try {
        $health = Invoke-RestMethod -Uri $healthUri -TimeoutSec 3
        if ($health.application -eq "MakeMyTrip Backend" -and $health.status -eq "UP") {
            Write-Host "A healthy MakeMyTrip backend is already running on port $serverPort; reusing it." -ForegroundColor Green
            exit 0
        }
    }
    catch {
        # Report the occupied port below without starting another application instance.
    }
    throw "Port $serverPort is already in use but is not serving a healthy MakeMyTrip backend at /api/health."
}

if (-not $mongoUriWasSet) {
    throw "MONGODB_URI is not configured. Add it to the local .env file or set it in the environment."
}

if (-not $env:MONGODB_URI.StartsWith("mongodb+srv://", [StringComparison]::OrdinalIgnoreCase)) {
    throw "MONGODB_URI must be a MongoDB Atlas mongodb+srv URI."
}

if (-not $jwtSecretWasSet) {
    $jwtBytes = New-Object byte[] 48
    $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $randomGenerator.GetBytes($jwtBytes)
        $env:JWT_SECRET = [Convert]::ToBase64String($jwtBytes)
    }
    finally {
        [Array]::Clear($jwtBytes, 0, $jwtBytes.Length)
        $randomGenerator.Dispose()
    }
}

if (-not $seedSettingWasSet) {
    $env:APP_DATA_SEED_ENABLED = "false"
}

if (-not $sampleDataSettingWasSet) {
    $env:APP_SAMPLE_DATA_ENABLED = "false"
}

$adminSettingWasSet = -not [string]::IsNullOrWhiteSpace($env:ADMIN_USER_ENABLED)
if (-not $adminSettingWasSet) {
    $env:ADMIN_USER_ENABLED = "false"
}

function Find-MavenExecutable {
    $mvnw = Join-Path $PSScriptRoot "mvnw.cmd"
    if (Test-Path -LiteralPath $mvnw -PathType Leaf) { return $mvnw }

    $mavenHome = $env:MAVEN_HOME
    if ([string]::IsNullOrWhiteSpace($mavenHome)) {
        $mavenHome = [Environment]::GetEnvironmentVariable("MAVEN_HOME", "User")
    }

    if (-not [string]::IsNullOrWhiteSpace($mavenHome)) {
        $mavenHomeExecutable = Join-Path $mavenHome "bin\mvn.cmd"
        if (Test-Path -LiteralPath $mavenHomeExecutable -PathType Leaf) { return $mavenHomeExecutable }
    }

    foreach ($cmdName in @("mvn.cmd", "mvn")) {
        $found = Get-Command $cmdName -CommandType Application -ErrorAction SilentlyContinue
        if ($null -ne $found -and (Test-Path -LiteralPath $found.Source -PathType Leaf)) {
            return $found.Source
        }
    }

    return $null
}

function Resolve-JdkTool([string]$toolName) {
    if (-not [string]::IsNullOrWhiteSpace($env:JAVA_HOME)) {
        $candidate = Join-Path $env:JAVA_HOME "bin\$toolName.exe"
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { return $candidate }
    }
    $cmd = Get-Command $toolName -CommandType Application -ErrorAction SilentlyContinue
    if ($null -ne $cmd) { return $cmd.Source }
    throw "$toolName was not found. Install JDK 21+ or configure JAVA_HOME."
}

function Ensure-RuntimeDependencies {
    $targetDir = Join-Path $PSScriptRoot "target"
    $runtimeLibDir = Join-Path $targetDir "runtime-lib"

    $existingJars = @()
    if (Test-Path -LiteralPath $runtimeLibDir) {
        $existingJars = @(Get-ChildItem -LiteralPath $runtimeLibDir -Filter "*.jar" -ErrorAction SilentlyContinue)
    }

    if ($existingJars.Count -lt 20) {
        $fatJar = Get-ChildItem -LiteralPath $targetDir -Filter "makemytrip-*.jar" -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -notlike "*.original" } |
            Select-Object -First 1

        if ($null -ne $fatJar) {
            Write-Host "Extracting Spring Boot runtime libraries from $($fatJar.Name) (one-time setup)..." -ForegroundColor DarkGray
            New-Item -ItemType Directory -Path $runtimeLibDir -Force | Out-Null
            Add-Type -AssemblyName System.IO.Compression.FileSystem
            $zip = [System.IO.Compression.ZipFile]::OpenRead($fatJar.FullName)
            try {
                foreach ($entry in $zip.Entries) {
                    if ($entry.FullName -like "BOOT-INF/lib/*.jar" -and $entry.Name -and $entry.Name -notlike "spring-boot-jarmode-tools*") {
                        $destPath = Join-Path $runtimeLibDir $entry.Name
                        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destPath, $true)
                    }
                }
            }
            finally {
                $zip.Dispose()
            }
            $existingJars = @(Get-ChildItem -LiteralPath $runtimeLibDir -Filter "*.jar" -ErrorAction SilentlyContinue)
        }
    }

    if ($existingJars.Count -ge 20) {
        return ($existingJars | ForEach-Object { $_.FullName })
    }

    # Fallback: resolve from local .m2 repository if packaged JAR was absent
    $m2Repo = Join-Path $env:USERPROFILE ".m2\repository"
    if (Test-Path -LiteralPath $m2Repo) {
        $excludePattern = 'maven-|plexus-|doxia-|junit-|mockito-|assertj-|hamcrest|byte-buddy|spring-boot-test|spring-test|spring-boot-devtools|spring-boot-starter-test|makemytrip-|surefire-|failsafe-'
        $dedup = @{}
        Get-ChildItem -LiteralPath $m2Repo -Recurse -Filter "*.jar" -ErrorAction SilentlyContinue |
            Where-Object {
                $_.Name -notlike "*-sources.jar" -and
                $_.Name -notlike "*-javadoc.jar" -and
                $_.Name -notlike "*-tests.jar" -and
                $_.Name -notmatch $excludePattern
            } |
            Sort-Object FullName |
            ForEach-Object {
                $artifactKey = $_.Directory.Parent.FullName
                $dedup[$artifactKey] = $_.FullName
            }
        if ($dedup.Count -ge 20) {
            return @($dedup.Values)
        }
    }

    throw "Apache Maven was not found and cached Spring Boot runtime dependencies could not be resolved."
}

function Invoke-JdkDirectBackend {
    $javaExe = Resolve-JdkTool "java"
    $javacExe = Resolve-JdkTool "javac"
    $runtimeJars = @(Ensure-RuntimeDependencies)
    $runtimeCp = $runtimeJars -join ";"

    $srcJavaDir = Join-Path $PSScriptRoot "src\main\java"
    $srcResDir = Join-Path $PSScriptRoot "src\main\resources"
    $targetDir = Join-Path $PSScriptRoot "target"
    $classesDir = Join-Path $targetDir "classes"
    $stampFile = Join-Path $classesDir ".jdk-build-stamp"
    $mainAppClass = Join-Path $classesDir "com\makemytrip\makemytrip\MakemytripApplication.class"

    $needsCompile = -not (Test-Path -LiteralPath $stampFile) -or -not (Test-Path -LiteralPath $mainAppClass)
    if (-not $needsCompile) {
        $stampTime = (Get-Item -LiteralPath $stampFile).LastWriteTimeUtc
        $newerSrc = Get-ChildItem -LiteralPath $srcJavaDir, $srcResDir -Recurse -File -ErrorAction SilentlyContinue |
            Where-Object { $_.LastWriteTimeUtc -gt $stampTime } |
            Select-Object -First 1
        if ($null -ne $newerSrc) {
            $needsCompile = $true
        }
    }

    if ($needsCompile) {
        Write-Host "Maven not found; compiling backend sources with javac..." -ForegroundColor Yellow
        New-Item -ItemType Directory -Path $classesDir -Force | Out-Null
        $javaFiles = @(Get-ChildItem -LiteralPath $srcJavaDir -Recurse -Filter "*.java" | ForEach-Object { '"' + ($_.FullName -replace '\\', '/') + '"' })
        $argFile = Join-Path $targetDir "jdk-compile.args"
        $argLines = @(
            "--release"
            "21"
            "-encoding"
            "UTF-8"
            "-parameters"
            "-d"
            ($classesDir -replace '\\', '/')
            "-cp"
            ('"' + ($runtimeCp -replace '\\', '/') + '"')
        ) + $javaFiles
        [System.IO.File]::WriteAllLines($argFile, $argLines, [System.Text.UTF8Encoding]::new($false))

        & $javacExe "@$argFile"
        if ($LASTEXITCODE -ne 0) {
            throw "javac compilation failed with exit code $LASTEXITCODE."
        }

        Copy-Item -Path (Join-Path $srcResDir "*") -Destination $classesDir -Recurse -Force
        [System.IO.File]::WriteAllText($stampFile, [DateTime]::UtcNow.ToString("o"))
    }

    $fullCp = "$classesDir;$runtimeCp"
    $tlsArgs = @()
    if (-not [Environment]::GetEnvironmentVariable("JAVA_TOOL_OPTIONS", "Process")) {
        # Use Windows Trusted Root Certification Authorities store so TLS-inspecting security software (e.g. Avast)
        # and standard public CAs are validated properly against the OS trust store without weakening TLS checks.
        $tlsArgs = @("-Djavax.net.ssl.trustStore=NONE", "-Djavax.net.ssl.trustStoreType=Windows-ROOT")
    }
    Write-Host "Launching Spring Boot via JDK directly (Maven bypassed)..." -ForegroundColor Green
    & $javaExe @tlsArgs "-Dfile.encoding=UTF-8" "-cp" $fullCp "com.makemytrip.makemytrip.MakemytripApplication"
    if ($LASTEXITCODE -ne 0) {
        throw "Backend Java process exited with code $LASTEXITCODE."
    }
}

Write-Host "Starting MakeMyTrip Spring Boot Backend on http://localhost:8080 ..." -ForegroundColor Cyan
if (-not $seedSettingWasSet) {
    Write-Host "Demo catalog seeding is disabled. Set APP_DATA_SEED_ENABLED=true to insert sample listings." -ForegroundColor DarkGray
}
if (-not $sampleDataSettingWasSet) {
    Write-Host "Optional sample-data seeding is disabled. Set APP_SAMPLE_DATA_ENABLED=true to seed only empty collections." -ForegroundColor DarkGray
}
if (-not $adminSettingWasSet) {
    Write-Host "Admin bootstrap is disabled. Configure ADMIN_USER_ENABLED, ADMIN_USER_EMAIL, and ADMIN_USER_PASSWORD to enable it." -ForegroundColor DarkGray
}

try {
    $mavenExecutable = Find-MavenExecutable
    if ($mavenExecutable) {
        & $mavenExecutable spring-boot:run
        if ($LASTEXITCODE -ne 0) {
            throw "Maven exited with code $LASTEXITCODE."
        }
    }
    else {
        Invoke-JdkDirectBackend
    }
}
finally {
    foreach ($name in $variablesLoadedFromFile) {
        Remove-Item -Path "Env:\$name" -ErrorAction SilentlyContinue
    }
    if (-not $jwtSecretWasSet) {
        Remove-Item Env:\JWT_SECRET -ErrorAction SilentlyContinue
    }
    if (-not $seedSettingWasSet) {
        Remove-Item Env:\APP_DATA_SEED_ENABLED -ErrorAction SilentlyContinue
    }
    if (-not $sampleDataSettingWasSet) {
        Remove-Item Env:\APP_SAMPLE_DATA_ENABLED -ErrorAction SilentlyContinue
    }
    if (-not $adminSettingWasSet) {
        Remove-Item Env:\ADMIN_USER_ENABLED -ErrorAction SilentlyContinue
    }
}
