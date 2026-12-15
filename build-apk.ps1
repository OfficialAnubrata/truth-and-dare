# Builds TruthOrDare.apk in this folder. Run: powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
# One-time prerequisite: install Android Studio and open it once (it downloads the Android SDK and ships a compatible JDK).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
if (-not (Test-Path $env:ANDROID_HOME)) { throw "Android SDK not found at $env:ANDROID_HOME - install Android Studio and open it once." }
$jbr = "$env:ProgramFiles\Android\Android Studio\jbr"
if (Test-Path $jbr) { $env:JAVA_HOME = $jbr }  # system JDK may be too new for Gradle
elseif (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) {  # stale JAVA_HOME: use newest installed JDK
  $env:JAVA_HOME = (Get-ChildItem "$env:ProgramFiles\Java" -Directory -Filter 'jdk-*' | Sort-Object Name -Descending)[0].FullName
}

node check.js; if ($LASTEXITCODE) { exit 1 }
node node_modules/@capacitor/cli/bin/capacitor sync android; if ($LASTEXITCODE) { exit 1 }

# gradlew.bat breaks on the '&' in this folder's name, so build through a temporary drive letter.
$drive = (70..90 | ForEach-Object { [char]$_ } | Where-Object { -not (Test-Path "${_}:\") } | Select-Object -Last 1) + ':'
subst $drive $PSScriptRoot
try {
  Push-Location "$drive\android"
  .\gradlew.bat assembleDebug; if ($LASTEXITCODE) { throw 'Gradle build failed' }
} finally {
  Pop-Location
  subst $drive /D
}
Copy-Item android\app\build\outputs\apk\debug\app-debug.apk TruthOrDare.apk -Force
Write-Host "Done: $PSScriptRoot\TruthOrDare.apk"
