# If dashboard is running, request a batch via local API; otherwise run CLI.
Set-Location (Split-Path $PSScriptRoot -Parent)
$port=3000
if(Test-Path .env){$line=Get-Content .env | Where-Object {$_ -match '^PORT=\d+$'} | Select-Object -First 1;if($line){$port=[int]($line.Split('=')[1])}}
try {$null=Invoke-RestMethod "http://127.0.0.1:$port/api/status" -TimeoutSec 3; $running=$true} catch {$running=$false}
if($running){Invoke-RestMethod "http://127.0.0.1:$port/api/run" -Method Post -ContentType 'application/json' -Body '{"agent":"all"}'}else{& node --env-file-if-exists=.env scripts/run.mjs;exit $LASTEXITCODE}
