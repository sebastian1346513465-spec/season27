# Adds Season 27 to the desktop, Start menu and startup. uninstall.ps1 reverses it.
$pc = $PSScriptRoot; $url = 'http://127.0.0.1:4827/'; $ico = Join-Path $pc 'season27.ico'
$node = (Get-Command node -ErrorAction Stop).Source
$browser = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { throw 'Install Chrome or Edge first.' }
"CreateObject(""WScript.Shell"").Run """"""$node"""" """"$pc\server.mjs"""""", 0, False" | Set-Content -Encoding Default (Join-Path $pc 'start-hidden.vbs')
$k = 'HKCU:\Software\Classes\AppUserModelId\Season27.App'; New-Item $k -Force | Out-Null
Set-ItemProperty $k DisplayName 'Season 27'; Set-ItemProperty $k IconUri (Join-Path (Split-Path $pc) 'app\icons\icon-192.png')
$sh = New-Object -ComObject WScript.Shell
function New-Link($path, $target, $arg) { $l = $sh.CreateShortcut($path); $l.TargetPath = $target; $l.Arguments = $arg; $l.WorkingDirectory = $pc; $l.IconLocation = $ico; $l.Save() }
New-Link (Join-Path ([Environment]::GetFolderPath('Startup')) 'Season 27 helper.lnk') "$env:WINDIR\System32\wscript.exe" "`"$pc\start-hidden.vbs`""
foreach ($d in 'Desktop', 'Programs') { New-Link (Join-Path ([Environment]::GetFolderPath($d)) 'Season 27.lnk') $browser "--app=$url" }
try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2 | Out-Null } catch { & "$env:WINDIR\System32\wscript.exe" "$pc\start-hidden.vbs" }
'Season 27 is installed.'
