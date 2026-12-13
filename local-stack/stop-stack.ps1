# Local stackni TOZA to'xtatish (ASCII-only: PowerShell 5.1 faylni ANSI o'qiydi).
#
# `taskkill /F` PGlite WAL'ini shikastlaydi (2026-12-12 hujjatlashtirilgan).
# Shu sabab jarayonga CTRL_BREAK_EVENT yuboriladi - `cli.mjs` SIGINT/SIGBREAK
# handleri bazani yopadi. Buyruq: `npm run db:stop`.
$ErrorActionPreference = 'Stop'

$procs = Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match 'cli\.mjs\s+start' }

if (-not $procs) {
  Write-Output 'stack: ishlayotgan jarayon topilmadi'
  exit 0
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ConsoleSignals {
  [DllImport("kernel32", SetLastError = true)] public static extern bool AttachConsole(int pid);
  [DllImport("kernel32", SetLastError = true)] public static extern bool FreeConsole();
  [DllImport("kernel32", SetLastError = true)] public static extern bool GenerateConsoleCtrlEvent(uint ctrlEvent, uint pid);
}
'@

foreach ($proc in $procs) {
  $targetPid = [int]$proc.ProcessId
  [ConsoleSignals]::FreeConsole() | Out-Null
  if (-not [ConsoleSignals]::AttachConsole($targetPid)) {
    Write-Output "stack: konsolga ulanib bolmadi (pid=$targetPid)"
    continue
  }
  # 1 = CTRL_BREAK_EVENT; qator 0 - konsolga birikkan barcha jarayonlar.
  [ConsoleSignals]::GenerateConsoleCtrlEvent(1, 0) | Out-Null
  Write-Output "stack: CTRL_BREAK yuborildi (pid=$targetPid)"
  [ConsoleSignals]::FreeConsole() | Out-Null
}

$deadline = (Get-Date).AddSeconds(25)
while ((Get-Date) -lt $deadline) {
  $alive = Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -match 'cli\.mjs\s+start' }
  if (-not $alive) {
    Write-Output 'stack: toza yopildi'
    exit 0
  }
  Start-Sleep -Milliseconds 500
}

Write-Output 'OGOHLANTIRISH: jarayon hali tirik - yozuv amalini bajarishda ehtiyot boling.'
exit 1
