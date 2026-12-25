# Windows PowerShell 5.1+. Build with the isolated SDK, without changing PATH or JAVA_HOME.
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'LiXiTet'
$tools = Join-Path $base 'tools'
$root = Split-Path -Parent $PSScriptRoot
$jdk = Join-Path $tools 'jdk-17\jdk-17.0.21.1+2\bin'
$build = Join-Path $tools 'build-tools-36\android-16'
$platform = Join-Path $tools 'platform-36\android-36\android.jar'
$output = Join-Path $root 'dist'

function Invoke-BuildTool([string]$exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "$exe failed with exit code $LASTEXITCODE" }
}

function Install-BuildTool([string]$name, [string]$check, [string]$url, [string]$algorithm, [string]$hash) {
    if (Test-Path -LiteralPath $check) { return }
    $folder = Join-Path $tools $name
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    $zip = Join-Path $tools "$name.zip"
    Write-Host "Preparing $name..."
    if (!(Test-Path -LiteralPath $zip)) {
        Invoke-BuildTool curl.exe --fail --show-error --location --retry 2 --proto '=https' --output "$zip.part" $url
        if ((Get-FileHash -LiteralPath "$zip.part" -Algorithm $algorithm).Hash -ne $hash) { throw "Invalid $name download" }
        Move-Item -LiteralPath "$zip.part" -Destination $zip
    }
    if ((Get-FileHash -LiteralPath $zip -Algorithm $algorithm).Hash -ne $hash) { throw "Invalid $name archive" }
    Invoke-BuildTool tar.exe -xf $zip -C $folder
}

# Keep the same private signing identity for updates. No passwords in source, files or command arguments in plain text.
function Set-SigningPassword([string]$store) {
    $protected = "$store.dpapi"
    $newKey = !(Test-Path -LiteralPath $store)
    if ($newKey -and (Test-Path -LiteralPath $protected)) {
        throw 'Signing key missing. Restore the original key before updating.'
    }
    if ($newKey) { $protected += '.pending' }
    if (!(Test-Path -LiteralPath $protected)) {
        if (Test-Path -LiteralPath $store) { throw 'Restore the saved DPAPI file before signing.' }
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($bytes)
        $rng.Dispose()
        $secret = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        $secret | ConvertFrom-SecureString | Set-Content -LiteralPath $protected -Encoding Ascii
    }
    $secret = Get-Content -LiteralPath $protected | ConvertTo-SecureString
    $env:LIXI_SIGN_PASS = [System.Net.NetworkCredential]::new('', $secret).Password
    if ($newKey) {
        Invoke-BuildTool "$jdk\keytool.exe" -genkeypair -storetype PKCS12 -keystore $store -alias lixi -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=Li Xi Tet' '-storepass:env' LIXI_SIGN_PASS
        Move-Item -LiteralPath $protected -Destination "$store.dpapi"
    }
}

Install-BuildTool 'jdk-17' "$jdk\javac.exe" 'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip' SHA256 'eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87'
Install-BuildTool 'build-tools-36' "$build\aapt2.exe" 'https://dl.google.com/android/repository/build-tools_r36_windows.zip' SHA1 'f16ccffd34de8790dede813a6c7d8e2c11a27b50'
Install-BuildTool 'platform-36' $platform 'https://dl.google.com/android/repository/platform-36_r02.zip' SHA1 '2c1a80dd4d9f7d0e6dd336ec603d9b5c55a6f576'

$scratch = Join-Path ([IO.Path]::GetTempPath()) ('li-xi-apk-' + [guid]::NewGuid().ToString('N'))
$work = New-Item -ItemType Directory -Path $scratch
try {
    Invoke-BuildTool node.exe "$PSScriptRoot\prepare.js" "$work\assets"
    Invoke-BuildTool "$build\aapt2.exe" compile --dir "$PSScriptRoot\res" -o "$work\resources.zip"
    Invoke-BuildTool "$build\aapt2.exe" link -I $platform --manifest "$PSScriptRoot\AndroidManifest.xml" -o "$work\app.apk" "$work\resources.zip"

    $sources = (Get-ChildItem -LiteralPath "$PSScriptRoot\src" -Filter '*.java').FullName
    Invoke-BuildTool "$jdk\javac.exe" -encoding UTF-8 --release 8 -classpath $platform -d "$work\classes" @sources
    Invoke-BuildTool "$jdk\jar.exe" cf "$work\code.jar" -C "$work\classes" .
    Invoke-BuildTool "$jdk\java.exe" -cp "$build\lib\d8.jar" com.android.tools.r8.D8 --release --lib $platform --min-api 30 --output $work.FullName "$work\code.jar"
    # jar keeps forward slashes for nested assets on Windows.
    Invoke-BuildTool "$jdk\jar.exe" uf "$work\app.apk" -C $work.FullName classes.dex -C $work.FullName assets
    Invoke-BuildTool "$build\zipalign.exe" -f 4 "$work\app.apk" "$work\aligned.apk"

    $keyDir = Join-Path $base 'signing'
    New-Item -ItemType Directory -Force -Path $keyDir | Out-Null
    $store = Join-Path $keyDir 'lixi.p12'
    try {
        Set-SigningPassword $store
        Invoke-BuildTool "$jdk\java.exe" -jar "$build\lib\apksigner.jar" sign --ks $store --ks-pass env:LIXI_SIGN_PASS --ks-key-alias lixi --v4-signing-enabled false --out "$work\signed.apk" "$work\aligned.apk"
    } finally {
        $env:LIXI_SIGN_PASS = $null
    }
    Invoke-BuildTool "$jdk\java.exe" -jar "$build\lib\apksigner.jar" verify --verbose "$work\signed.apk"
    Invoke-BuildTool "$build\zipalign.exe" -c 4 "$work\signed.apk"
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead("$work\signed.apk")
    try {
        foreach ($file in Get-ChildItem -LiteralPath "$work\assets" -File -Recurse) {
            $entryName = $file.FullName.Substring($work.FullName.Length + 1).Replace('\', '/')
            $entry = $archive.GetEntry($entryName)
            if (!$entry -or $entry.Length -ne $file.Length) { throw "Invalid asset: $entryName" }
        }
    } finally {
        $archive.Dispose()
    }
    New-Item -ItemType Directory -Force -Path $output | Out-Null
    $apk = Join-Path $output 'LiXiTet.apk'
    Copy-Item -LiteralPath "$work\signed.apk" -Destination $apk
    Write-Host "APK: $apk"
    Write-Host "SHA-256: $((Get-FileHash -LiteralPath $apk).Hash)"
} finally {
    $target = Get-Item -LiteralPath $scratch -Force
    if ($target.FullName -ne $scratch -or $target.Parent.FullName -ne [IO.Path]::GetTempPath().TrimEnd('\') -or
            $target.Name -notmatch '^li-xi-apk-[0-9a-f]{32}$' -or ($target.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Unexpected build directory'
    }
    Remove-Item -LiteralPath $target.FullName -Recurse -Force
}
