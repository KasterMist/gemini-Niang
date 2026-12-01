param([string]$StateDir,[string]$HostExecutablePath,[switch]$TestMode,[switch]$NoRefresh,[switch]$ShowInTaskbar,[switch]$SyntheticRhythmTest,[ValidateRange(0,3600)][int]$AutoCloseSeconds=0)
$ErrorActionPreference='Stop';$root=Split-Path $PSScriptRoot -Parent
. (Join-Path $root 'desktop/host-path.ps1')
if($HostExecutablePath){$null=Get-GeminiHostConfiguration -ExplicitPath $HostExecutablePath}
$build=(& (Join-Path $PSScriptRoot 'Build-DesktopHost.ps1')|Out-String)|ConvertFrom-Json
$args='--root '+(ConvertTo-GeminiNativeArgument $root)
if($StateDir){$args+=' --state-dir '+(ConvertTo-GeminiNativeArgument ([IO.Path]::GetFullPath($StateDir)))}
if($HostExecutablePath){$args+=' --host-executable '+(ConvertTo-GeminiNativeArgument $HostExecutablePath)}
if($TestMode){$args+=' --test'};if($NoRefresh){$args+=' --no-refresh'};if($ShowInTaskbar){$args+=' --show-taskbar'}
if($AutoCloseSeconds){$args+=' --auto-close '+$AutoCloseSeconds}
if($SyntheticRhythmTest){$args+=' --synthetic-rhythm'}
Start-Process -FilePath $build.executable -ArgumentList $args -WindowStyle Hidden
Write-Output ('Gemini GUI host started: '+$build.executable)
