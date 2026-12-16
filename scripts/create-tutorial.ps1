$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$assets = Join-Path $root 'docs/assets'
$work = 'C:/business-x-ray-tutorial-work'
New-Item -ItemType Directory -Force -Path $assets, $work | Out-Null

$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) { throw 'FFmpeg no está disponible en PATH.' }

$slides = @(
  @{ title = 'BUSINESS X-RAY'; subtitle = 'Diagnostico con evidencia publica' },
  @{ title = 'PREPARA EL PROYECTO'; subtitle = 'npm ci  |  env  |  PostgreSQL' },
  @{ title = 'CUENTAS REALES'; subtitle = 'Nombre  |  Empresa  |  Google  |  GitHub' },
  @{ title = 'ANALISIS HTTPS'; subtitle = 'Paginas  |  Robots  |  Sitemap  |  PageSpeed' },
  @{ title = 'INFORMES GUARDADOS'; subtitle = 'PostgreSQL  |  JSON  |  PDF  |  Evidencia' },
  @{ title = 'PUBLICA CON SEGURIDAD'; subtitle = 'Tests  |  GitHub  |  Vercel  |  Business X-Ray' }
)

$cardFiles = @()
for ($index = 0; $index -lt $slides.Count; $index++) {
  $slide = $slides[$index]
  $number = '{0:D2}' -f ($index + 1)
  $png = Join-Path $work "$number.png"
  $video = Join-Path $work "$number.mp4"

  $bitmap = New-Object System.Drawing.Bitmap(1920, 1080)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.Color]::FromArgb(247, 249, 254))
  $header = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(19, 27, 53))
  $blue = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(36, 89, 232))
  $graphics.FillRectangle($header, 0, 0, 1920, 180)

  $titleFont = New-Object System.Drawing.Font('Arial', 66, [System.Drawing.FontStyle]::Bold)
  $subtitleFont = New-Object System.Drawing.Font('Arial', 38, [System.Drawing.FontStyle]::Regular)
  $titleSize = $graphics.MeasureString($slide.title, $titleFont)
  $subtitleSize = $graphics.MeasureString($slide.subtitle, $subtitleFont)
  $white = [System.Drawing.Brushes]::White
  $graphics.DrawString($slide.title, $titleFont, $white, (1920 - $titleSize.Width) / 2, 58)
  $graphics.DrawString($slide.subtitle, $subtitleFont, $blue, (1920 - $subtitleSize.Width) / 2, 565)

  $bitmap.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose(); $bitmap.Dispose()

  & $ffmpeg -y -hide_banner -loglevel error -loop 1 -i $png -t 8 -r 30 -c:v libx264 -pix_fmt yuv420p -movflags +faststart $video
  if ($LASTEXITCODE -ne 0) { throw "No se pudo crear la tarjeta $number" }
  $cardFiles += $video
}

$list = Join-Path $work 'list.txt'
$cardFiles | ForEach-Object { "file '$($_.Replace('\', '/'))'" } | Set-Content -Encoding ascii $list
$outputVideo = Join-Path $assets 'business-x-ray-tutorial.mp4'
& $ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i $list -c copy $outputVideo
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el MP4 final.' }

Remove-Item -Recurse -Force $work
Write-Output $outputVideo
