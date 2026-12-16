$script=Join-Path $PSScriptRoot 'scripts\daily.ps1'
$action=New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -File "'+$script+'"')
$trigger=New-ScheduledTaskTrigger -Daily -At 9am
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'SupportFlow AI Daily Run' -Action $action -Trigger $trigger -Settings $settings -Description 'Run support agents daily while the Windows computer is available' -Force
