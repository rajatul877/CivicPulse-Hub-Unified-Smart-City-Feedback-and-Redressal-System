param(
    [string]$JdkHome = 'C:\Program Files\Java\jdk-17',
    [string]$MvnCmd = 'mvn'
)

$toolchainsPath = "$env:USERPROFILE\.m2\toolchains.xml"

Write-Host "Writing toolchains.xml -> $toolchainsPath (jdkHome: $JdkHome)"
$xml = @"
<toolchains>
  <toolchain>
    <type>jdk</type>
    <provides>
      <version>17</version>
      <vendor>temurin</vendor>
    </provides>
    <configuration>
      <jdkHome>$JdkHome</jdkHome>
    </configuration>
  </toolchain>
</toolchains>
"@

New-Item -ItemType Directory -Force -Path (Split-Path $toolchainsPath) | Out-Null
$xml | Out-File -FilePath $toolchainsPath -Encoding UTF8

Write-Host "Toolchains written. Verifying contents..."
Get-Content $toolchainsPath | Write-Host

Push-Location "$(Split-Path -Path $MyInvocation.MyCommand.Definition -Parent)\.."
Write-Host "Running: $MvnCmd -T1C -DskipTests clean package (logging to mvn-build.log)"
& $MvnCmd -T1C -DskipTests clean package 2>&1 | Tee-Object -FilePath mvn-build.log

if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed. Running debug compile to capture full logs to mvn-debug.log"
    & $MvnCmd -X -DskipTests compile 2>&1 | Tee-Object -FilePath mvn-debug.log
    Write-Host "Logs: $(Get-Location)\mvn-debug.log and mvn-build.log"
    Pop-Location
    exit $LASTEXITCODE
}

Write-Host "Build succeeded. Artifact(s) in target\"
Pop-Location
