# Prints the program in front, seconds since last input, and whether sound or video is playing.
# It never reads window titles, song names, keys or websites.
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class S27 {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [StructLayout(LayoutKind.Sequential)] struct LII { public uint s; public uint t; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII l);
  public static uint Front() { uint p; GetWindowThreadProcessId(GetForegroundWindow(), out p); return p; }
  public static uint Idle() { var l = new LII(); l.s = 8; GetLastInputInfo(ref l); return ((uint)Environment.TickCount - l.t) / 1000; }
}
'@
$mgr = $null
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $T = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $as = [WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  $task = $as.MakeGenericMethod($T).Invoke($null, @($T::RequestAsync())); [void]$task.Wait(5000); $mgr = $task.Result
} catch {}
$parent = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID").ParentProcessId
while (Get-Process -Id $parent -ErrorAction SilentlyContinue) {
  $app = ''; try { $app = (Get-Process -Id ([S27]::Front()) -ErrorAction Stop).ProcessName } catch {}
  $media = $false; try { foreach ($s in $mgr.GetSessions()) { if ("$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') { $media = $true } } } catch {}
  [Console]::Out.WriteLine((@{ app = $app; idle = [S27]::Idle(); media = $media } | ConvertTo-Json -Compress)); [Console]::Out.Flush()
  Start-Sleep -Seconds 15
}
