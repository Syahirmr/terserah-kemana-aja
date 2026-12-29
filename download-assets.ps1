# Jalankan dari PowerShell. Berkas lama tidak ditimpa.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Join-Path $PSScriptRoot 'public'
$assets = @(
    @{ File='env/sunset.hdr'; SHA256='92FE2B29B1957828FB8925A57633540BBBA5BF380D9285ED553443E834249352'
       Url='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/venice_sunset_1k.hdr' }
    @{ File='models/truck.glb'; SHA256='A5D107B5B06F8CA2D8D7E66AE6309F2E1A25CAC577C5DB8EBB661B3F0CA5ED8F'
       Url='https://static.poly.pizza/f4b28921-b45e-4653-b54c-c3976e4ea0fe.glb' }
    @{ File='models/palm.glb'; SHA256='AE8C66E5E2206C5EFD12C2CF96B9064F643076C2D8BAC5F3C5F457B2EE6491CA'
       Url='https://static.poly.pizza/4c17decd-3087-4afe-9611-cfd92cca47cd.glb' }
    @{ File='models/pine.glb'; SHA256='DE378BDC2D1FAF7E6B76F96EC4566231E39049753AA680397649900C74D0B0BB'
       Url='https://static.poly.pizza/4ab9f316-03f8-4588-9dcb-ca4f02f4219b.glb' }
    @{ File='models/angkot.glb'; SHA256='FD9BDB64A0063F5BE0B9B1E8326690755E915F7D54EA0438079C350522931B75'
       Url='https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/van/van.glb' }
    @{ File='textures/asphalt/color.jpg'; SHA256='1AA5CE99F58A625C71D48CFC3E68B65CA85CCB00F39E045C0A928608A0EA25ED'
       Url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_diff_1k.jpg' }
    @{ File='textures/asphalt/normal.jpg'; SHA256='42A1C381B53204E83A982DB2864479A30BC127BBDEEBB1006F8EE51BFF099DF3'
       Url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_nor_gl_1k.jpg' }
    @{ File='textures/asphalt/roughness.jpg'; SHA256='70BA3EDC65525EB4DC366CF010CA7AE0BD34E0251FF0225C2DAD627A873D0712'
       Url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_rough_1k.jpg' }
)
$missing = @()
foreach ($item in $assets) {
    $path = Join-Path $root $item.File
    if (Test-Path -LiteralPath $path) {
        if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $item.SHA256) {
            Write-Warning "Berkas berbeda, dipertahankan: $path"
        }
        continue
    }
    $null = New-Item -ItemType Directory -Path (Split-Path -Parent $path) -Force
    $temp = "$path.$([guid]::NewGuid()).part"
    try {
        Invoke-WebRequest -Uri $item.Url -OutFile $temp -TimeoutSec 60 -UseBasicParsing
        if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $item.SHA256) {
            throw "SHA256 berbeda"
        }
        Move-Item -LiteralPath $temp -Destination $path
        Write-Output "Terpasang $path"
    } catch {
        Write-Warning "$path - $_"
        $missing += $item.File
    } finally {
        if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
    }
}
if (!(Test-Path -LiteralPath (Join-Path $root 'models/vario.glb')) -or
    !(Test-Path -LiteralPath (Join-Path $root 'models/bus.glb'))) {
    node (Join-Path $PSScriptRoot 'scripts/build-models.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Gagal membuat model lokal. Periksa Node 22.18+ dan dependensi proyek.' }
}
if ($missing.Count) { throw "Belum terpasang: $($missing -join ', '). Fallback tetap tersedia." }
Write-Output 'Aset tersedia. Mulai ulang Vite atau build ulang untuk memperbarui daftar aset.'
