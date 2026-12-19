$ErrorActionPreference = "Stop"

$sysNode = "C:\Program Files\nodejs"
if (Test-Path $sysNode) {
    $env:PATH = "$sysNode;$env:PATH"
}

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Error "未检测到 Node.js，请安装 Node.js 18+ 后重试。"
    exit 1
}

$npmCmd = "C:\Program Files\nodejs\npm.cmd"
if (-not (Test-Path $npmCmd)) {
    $npmCmd = "npm.cmd"
}

Write-Host "使用 Node.js: $($nodeCmd.Source) ($(node -v))" -ForegroundColor Cyan
Set-Location (Join-Path $PSScriptRoot "web")

if (-not (Test-Path "node_modules")) {
    Write-Host "正在安装前端依赖..." -ForegroundColor Yellow
    & $npmCmd install
}

Write-Host "正在启动 GenAI Academy (http://127.0.0.1:5173)..." -ForegroundColor Green
& $npmCmd run dev -- --host 127.0.0.1 --port 5173

