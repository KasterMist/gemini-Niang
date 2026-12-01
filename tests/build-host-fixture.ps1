param([Parameter(Mandatory=$true)][string]$OutputPath)
$ErrorActionPreference='Stop'
$parameters=[CodeDom.Compiler.CompilerParameters]::new()
$parameters.GenerateExecutable=$true;$parameters.GenerateInMemory=$false
$parameters.OutputAssembly=[IO.Path]::GetFullPath($OutputPath);$parameters.CompilerOptions='/target:winexe'
$parameters.ReferencedAssemblies.AddRange([string[]]@('System.dll','System.Drawing.dll','System.Windows.Forms.dll'))
Add-Type -Path (Join-Path $PSScriptRoot 'host-fixture.cs') -CompilerParameters $parameters
