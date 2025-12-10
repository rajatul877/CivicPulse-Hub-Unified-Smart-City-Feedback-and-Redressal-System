# Non-interactive build script for CivicPulse backend
# Detect JDK 17, set JAVA_HOME for this session, clean and build the Maven project.

$backendDir = "C:\Users\rajat\Desktop\project\backend"
$logFile = Join-Path $backendDir 'mvn-build.log'
$debugLog = Join-Path $backendDir 'mvn-debug.log'

function Find-Jdk17 {
    param()
    $searchRoots = @("C:\Program Files\Java", "C:\Program Files", "C:\Program Files (x86)", "C:\Users\$env:USERNAME\AppData\Local\Programs")
    $candidates = @()
    foreach ($root in $searchRoots) {
        if (Test-Path $root) {
            try {
                $dirs = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'jdk-?17|jdk17|temurin-17|jdk-17|jdk17|corretto-17|amazon-corretto-17|jdk-17.*' } | Select-Object -ExpandProperty FullName
                if ($dirs) { $candidates += $dirs }
            } catch {}
        }
    }
    # Also check common vendor patterns
    $common = @(
        'C:\Program Files\Eclipse Adoptium\jdk-17*',
        'C:\Program Files\Amazon Corretto\jdk17*',
        'C:\Program Files\Zulu\zulu-17*',
        'C:\Program Files\AdoptOpenJDK\jdk-17*'
    )
    foreach ($p in $common) {
        try {
            $found = Get-ChildItem -Path $p -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName -ErrorAction SilentlyContinue
            if ($found) { $candidates += $found }
        } catch {}
    }
    $candidates = $candidates | Sort-Object -Unique
    foreach ($jd in $candidates) {
        $jbin = Join-Path $jd 'bin\java.exe'
        $jcbin = Join-Path $jd 'bin\javac.exe'
        if ((Test-Path $jbin) -and (Test-Path $jcbin)) {
            try {
                $verOut = & $jbin -version 2>&1
                if ($verOut -match 'version "17') { return $jd }
                if ($verOut -match '17\.') { return $jd }
            } catch {}
        }
    }
    # Build: skip tests, use a single reliable invocation and enable parallel threads for faster builds
    Write-Host "[info] Running mvn -DskipTests -T1C clean package" -ForegroundColor Cyan
    if (Test-Path $logFile) { Remove-Item $logFile -Force -ErrorAction SilentlyContinue }

    # Ensure mvn picks up the JDK we've set in this session by re-checking mvn -v
    $mvnVersionOutput2 = & mvn -v 2>&1 | Out-String
        # Prepare explicit javac executable property to force forked compilation
        $javacExecutable = Join-Path $env:JAVA_HOME 'bin\javac.exe'
        $mavenCompilerOverrides = "-Dmaven.compiler.fork=true -Dmaven.compiler.executable=`"$javacExecutable`""
    if ($mvnVersionOutput2 -match 'Java version:.*17|java version "17') {
        Write-Host "[info] mvn is using Java 17 (as expected). Proceeding with build." -ForegroundColor Green
            & mvn -DskipTests -T1C clean package $mavenCompilerOverrides 2>&1 | Tee-Object -FilePath $logFile
    } else {
        Write-Host "[warn] mvn is not showing Java 17. Attempting to invoke Maven using the discovered JDK 17 java.exe (fallback)." -ForegroundColor Yellow
        # Try to locate the mvn launcher JAR (plexus-classworlds) from the mvn command location
        $mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
        if ($mvnCmd) {
            $mvnParent = Split-Path $mvnCmd.Source -Parent
            $bootDir = Join-Path $mvnParent 'boot'
            $bootJar = Get-ChildItem -Path $bootDir -Filter 'plexus-classworlds*.jar' -File -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($bootJar) {
                $bootJarPath = $bootJar.FullName
                Write-Host "[info] Launching mvn via: $($env:JAVA_HOME)\bin\java.exe -cp $bootJarPath org.codehaus.plexus.classworlds.launcher.Launcher -DskipTests -T1C clean package" -ForegroundColor Cyan
                    & (Join-Path $env:JAVA_HOME 'bin\java.exe') -cp $bootJarPath org.codehaus.plexus.classworlds.launcher.Launcher -DskipTests -T1C clean package $mavenCompilerOverrides 2>&1 | Tee-Object -FilePath $logFile
            } else {
                Write-Host "[warn] Could not find mvn boot launcher jar; falling back to calling mvn normally" -ForegroundColor Yellow
                    & mvn -DskipTests -T1C clean package $mavenCompilerOverrides 2>&1 | Tee-Object -FilePath $logFile
            }
        } else {
            Write-Host "[warn] mvn command not found; attempting direct mvn call" -ForegroundColor Yellow
                & mvn -DskipTests -T1C clean package $mavenCompilerOverrides 2>&1 | Tee-Object -FilePath $logFile
        }
    }
    exit 3
}
Push-Location $backendDir

# Clean and remove target
Write-Host "[info] Running mvn clean" -ForegroundColor Cyan
mvn clean 2>&1 | Tee-Object -FilePath $logFile
if (Test-Path '.\target') {
    try { Remove-Item -Recurse -Force .\target -ErrorAction Stop; Write-Host "[info] Removed existing target/" -ForegroundColor Green } catch { Write-Host "[warn] Could not remove target/: $_" -ForegroundColor Yellow }
}

# Build
Write-Host "[info] Running mvn -DskipTests package" -ForegroundColor Cyan
if (Test-Path $logFile) { Remove-Item $logFile -Force -ErrorAction SilentlyContinue }
# If mvn is using a different Java runtime (e.g. Java 24), launch Maven with the discovered JDK 17 explicitly
$usingJdkOk = $false
if ($mvnVersionOutput -and ($mvnVersionOutput -match 'Java version:.*17|java version "17')) { $usingJdkOk = $true }

if ($usingJdkOk) {
    & mvn -DskipTests package 2>&1 | Tee-Object -FilePath $logFile
} else {
    Write-Host "[warn] mvn appears to be running with a different Java runtime. Launching Maven using JDK 17 java.exe" -ForegroundColor Yellow
    # Try to locate the mvn launcher JAR (plexus-classworlds) from the mvn command location
    $mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
    if ($mvnCmd) {
        $mvnParent = Split-Path $mvnCmd.Source -Parent
        $bootDir = Join-Path $mvnParent 'boot'
        $bootJar = Get-ChildItem -Path $bootDir -Filter 'plexus-classworlds*.jar' -File -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($bootJar) {
            $bootJarPath = $bootJar.FullName
            Write-Host "[info] Launching mvn via: $($jdk17)\bin\java.exe -cp $bootJarPath org.codehaus.plexus.classworlds.launcher.Launcher -DskipTests package" -ForegroundColor Cyan
            & (Join-Path $jdk17 'bin\java.exe') -cp $bootJarPath org.codehaus.plexus.classworlds.launcher.Launcher -DskipTests package 2>&1 | Tee-Object -FilePath $logFile
        } else {
            Write-Host "[warn] Could not find mvn boot launcher jar; falling back to calling mvn normally" -ForegroundColor Yellow
            & mvn -DskipTests package 2>&1 | Tee-Object -FilePath $logFile
        }
    } else {
        Write-Host "[warn] mvn command not found; attempting direct mvn call" -ForegroundColor Yellow
        & mvn -DskipTests package 2>&1 | Tee-Object -FilePath $logFile
    }
}

# Check for success
$log = Get-Content $logFile -Raw -ErrorAction SilentlyContinue
if ($log -and $log -match 'BUILD SUCCESS') {
    Write-Host "[SUCCESS] BUILD SUCCESS" -ForegroundColor Green
    # List generated JAR(s)
    $jars = Get-ChildItem -Path .\target -Filter '*.jar' -File -Recurse -ErrorAction SilentlyContinue
    if ($jars) {
        Write-Host "[info] Generated JAR(s):" -ForegroundColor Green
        $jars | ForEach-Object { Write-Host "    $($_.FullName)" }
    } else {
        Write-Host "[warn] No JAR found in target/ despite BUILD SUCCESS" -ForegroundColor Yellow
    }
    Pop-Location
    exit 0
} else {
    Write-Host "[ERROR] Build failed. Running debug build to collect detailed logs..." -ForegroundColor Red
    if (Test-Path $debugLog) { Remove-Item $debugLog -Force -ErrorAction SilentlyContinue }
    & mvn -DskipTests package -e -X 2>&1 | Tee-Object -FilePath $debugLog
    Write-Host "[info] Debug log written to: $debugLog" -ForegroundColor Cyan
    # Extract ERROR lines
    $errors = Select-String -Path $debugLog -Pattern '^\[ERROR\]' -SimpleMatch | ForEach-Object { $_.Line }
    if ($errors.Count -gt 0) {
        Write-Host "\n===== [ERROR] lines from mvn debug log =====" -ForegroundColor Red
        $errors | ForEach-Object { Write-Host $_ }
    } else {
        Write-Host "[warn] No [ERROR] lines found in debug log; showing last 200 lines for context" -ForegroundColor Yellow
        Get-Content $debugLog -Tail 200 | ForEach-Object { Write-Host $_ }
    }
    Pop-Location
    exit 4
}
