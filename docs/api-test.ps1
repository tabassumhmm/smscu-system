function Call-Api($Method, $Path, $Body = $null, $Token = $null) {
  $headers = @{ Accept = "application/json" }
  if ($Token) { $headers["Authorization"] = "Bearer $Token" }
  $uri = "http://localhost:8000/api/$Path"
  try {
    if ($Body) { $r = Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ContentType "application/json" -Body $Body }
    else { $r = Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers }
    "HTTP 200 OK"
    $r | ConvertTo-Json -Depth 8
  } catch {
    "HTTP " + [int]$_.Exception.Response.StatusCode
    $msg = $_.ErrorDetails.Message
    if (-not $msg) {
      $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
      $msg = $reader.ReadToEnd()
    }
    $msg
  }
}

function Get-Token($LoginId, $Password = "Student@2026") {
  $body = @{ login_id = $LoginId; password = $Password } | ConvertTo-Json
  (Invoke-RestMethod -Method Post -Uri http://localhost:8000/api/auth/login -ContentType "application/json" -Headers @{Accept="application/json"} -Body $body).token
}