param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\.backups')
)

$ErrorActionPreference = 'Stop'

if (-not $env:DATABASE_URL) {
    throw 'DATABASE_URL no está configurado.'
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
    throw 'pg_dump no está disponible en PATH.'
}

$resolvedOutput = [System.IO.Path]::GetFullPath((Resolve-Path (Split-Path $OutputDirectory -Parent)).Path + '\' + (Split-Path $OutputDirectory -Leaf))
New-Item -ItemType Directory -Force -Path $resolvedOutput | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputFile = Join-Path $resolvedOutput ("business-x-ray-$stamp.dump")
& $pgDump.Source --format=custom --no-owner --no-acl --dbname=$env:DATABASE_URL --file=$outputFile

if ($LASTEXITCODE -ne 0) {
    throw 'pg_dump terminó con error.'
}

Write-Host "Copia creada: $outputFile"
