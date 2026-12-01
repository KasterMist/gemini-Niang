# Deterministic host selection. Never discover or execute arbitrary programs.
function Get-GeminiHostConfiguration([string]$ExplicitPath,[string]$StateDirectory) {
  $source='default';$candidate=Join-Path $env:LOCALAPPDATA 'Programs\antigravity\Antigravity.exe'
  if($ExplicitPath){$candidate=$ExplicitPath;$source='explicit'}
  elseif($StateDirectory){
    $file=Join-Path $StateDirectory 'config.json'
    if([IO.File]::Exists($file)){
      $config=[IO.File]::ReadAllText($file)|ConvertFrom-Json
      if($config.PSObject.Properties.Name-contains 'hostExecutablePath'){
        if($config.hostExecutablePath-isnot [string]){throw 'Configured Antigravity hostExecutablePath must be an absolute executable path.'}
        $candidate=$config.hostExecutablePath;$source='config'
      }
    }
  }
  if([string]::IsNullOrWhiteSpace($candidate)-or $candidate-notmatch '^(?:[a-zA-Z]:[\\/]|\\\\[^\\/]+[\\/][^\\/]+[\\/])'-or [IO.Path]::GetFileName($candidate)-ine 'Antigravity.exe'){
    throw 'Antigravity host path must be an absolute path ending in Antigravity.exe.'
  }
  $full=[IO.Path]::GetFullPath($candidate)
  # A removed/moved app must not redirect selection to some other running process.
  [pscustomobject]@{path=$full;source=$source;exists=[IO.File]::Exists($full)}
}

function ConvertTo-GeminiNativeArgument([string]$Value) {
  # Windows CRT parsing: double backslashes before quotes and the closing quote.
  $escaped=[regex]::Replace($Value,'(\\*)"','$1$1\"')
  '"'+[regex]::Replace($escaped,'(\\+)$','$1$1')+'"'
}
