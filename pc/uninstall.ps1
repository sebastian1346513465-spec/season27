# Removes shortcuts, startup and the helper. Your save stays in pc\data.
foreach ($d in 'Desktop', 'Programs') { Remove-Item (Join-Path ([Environment]::GetFolderPath($d)) 'Season 27.lnk') -ErrorAction SilentlyContinue }
Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'Season 27 helper.lnk') -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Classes\AppUserModelId\Season27.App' -Recurse -ErrorAction SilentlyContinue
$c = Get-NetTCPConnection -LocalPort 4827 -State Listen -ErrorAction SilentlyContinue
if ($c) { $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c[0].OwningProcess)"; if ($p.CommandLine -like '*server.mjs*') { Stop-Process -Id $p.ProcessId -Confirm:$false } }
'Season 27 is removed. Your save is still in pc\data.'
