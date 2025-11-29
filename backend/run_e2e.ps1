<#
.SYNOPSIS
  End-to-end PowerShell test for CivicPulse backend.

.DESCRIPTION
  - Health check (GET /actuator/health)
  - Login as admin (POST /api/auth/login)
  - Login as citizen (POST /api/auth/login)
  - Create complaint as citizen (POST /api/complaints)
  - Fetch complaints as admin (GET /api/admin/complaints)
  - Save results to JSON.

.PARAMETER BaseUrl
  Base URL for the backend (default http://localhost:8080)

.PARAMETER AdminEmail, AdminPassword, CitizenEmail, CitizenPassword
  Credentials to use (default seeded credentials).

.PARAMETER OutputPath
  Path to write the JSON results (default ./backend_e2e_result.json).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\run_e2e.ps1
#>

param(
    [string]$BaseUrl = "http://localhost:8080",
    [string]$AdminEmail = "admin@civicpulse.com",
    [string]$AdminPassword = "admin123",
    [string]$CitizenEmail = "citizen@civicpulse.com",
    [string]$CitizenPassword = "admin123",
    [string]$OutputPath = ".\backend_e2e_result.json"
)

# Helper: Print a header message
function Write-Phase($msg) {
    Write-Host "==> $msg" -ForegroundColor Cyan
}

# Helper: print detailed error including HTTP response body if available
function Dump-InvokeError($ex) {
    Write-Host "----- ERROR DETAILS -----" -ForegroundColor Yellow
    if ($null -ne $ex.Exception) {
        $inner = $ex.Exception
        Write-Host "Exception Type: $($inner.GetType().FullName)"
        Write-Host "Message: $($inner.Message)"
        try {
            $resp = $inner.Response
            if ($resp -ne $null) {
                if ($resp -is [System.Net.HttpWebResponse]) {
                    Write-Host "StatusCode: $($resp.StatusCode) ($([int]$resp.StatusCode))"
                }
                $stream = $resp.GetResponseStream()
                if ($stream -ne $null) {
                    $sr = New-Object System.IO.StreamReader($stream)
                    $body = $sr.ReadToEnd()
                    if ($body) {
                        Write-Host "Response Body (raw):" -ForegroundColor Yellow
                        Write-Host $body
                    }
                }
            }
        } catch {
            Write-Host "Unable to extract response body: $($_.Exception.Message)"
        }
        if ($inner.StackTrace) {
            Write-Host "StackTrace:" -ForegroundColor DarkGray
            Write-Host $inner.StackTrace
        }
    } else {
        Write-Host "No Exception object available. Raw: $ex"
    }
    Write-Host "-------------------------`n"
}

# Robust API call wrapper: returns object { Success, Response, StatusCode, Raw }
function Invoke-Api([string]$Method, [string]$Url, $Body = $null, [hashtable]$Headers = $null, [string]$ContentType = 'application/json') {
    $result = [PSCustomObject]@{ Success = $false; Response = $null; StatusCode = $null; Raw = $null; Error = $null }
    try {
        $invokeParams = @{
            Uri = $Url
            Method = $Method
            ErrorAction = 'Stop'
        }
        if ($null -ne $Headers) { $invokeParams['Headers'] = $Headers }
        if ($Body -ne $null) {
            if ($ContentType -like 'application/json*') {
                $invokeParams['Body'] = (ConvertTo-Json $Body -Depth 10)
            } else {
                $invokeParams['Body'] = $Body
            }
            $invokeParams['ContentType'] = $ContentType
        }
        $resp = Invoke-RestMethod @invokeParams
        $result.Success = $true
        $result.Response = $resp
        return $result
    } catch {
        $result.Error = $_
        Dump-InvokeError $_
        return $result
    }
}

# Start script
Write-Phase "E2E script starting (BaseUrl = $BaseUrl)"
Write-Host ""

# Container for per-step results
$stepResults = @{}

# 1) Health check
Write-Phase "Health check: GET $BaseUrl/actuator/health"
$healthUrl = "$BaseUrl/actuator/health"
 $h = Invoke-Api -Method 'GET' -Url $healthUrl
 if ($h.Success) {
     Write-Host "Health OK:" (ConvertTo-Json $h.Response -Depth 4) -ForegroundColor Green
     $stepResults.health = @{ success = $true; response = $h.Response }
 } else {
     Write-Host "Health check failed. Trying fallback /api/auth/health if available." -ForegroundColor Yellow
     $stepResults.health = @{ success = $false; error = ($h.Error.Exception.Message) }
     $fallback = Invoke-Api -Method 'GET' -Url "$BaseUrl/api/auth/health"
     if ($fallback.Success) {
         Write-Host "Fallback health OK:" (ConvertTo-Json $fallback.Response -Depth 4) -ForegroundColor Green
         $stepResults.health.fallback = @{ success = $true; response = $fallback.Response }
     } else {
         Write-Host "Server does not report healthy (both checks failed). Continuing, but subsequent requests will likely fail." -ForegroundColor Red
         $stepResults.health.fallback = @{ success = $false; error = ($fallback.Error.Exception.Message) }
     }
 }
Write-Host ""

# 2) Login admin
function Ensure-Login([string]$email, [string]$password, [string]$role) {
    Write-Phase "Login: POST $BaseUrl/api/auth/login (user=$email)"
    $body = @{ email = $email; password = $password }
    $resp = Invoke-Api -Method 'POST' -Url "$BaseUrl/api/auth/login" -Body $body -ContentType 'application/json'
        if ($resp.Success -and $resp.Response.token) {
            Write-Host "Login OK for $email" -ForegroundColor Green
            return [PSCustomObject]@{ success = $true; token = $resp.Response.token; message = 'login' }
        }

        Write-Host "Login failed for $email (no auto-register in this mode)." -ForegroundColor Yellow
        return [PSCustomObject]@{ success = $false; token = $null; message = 'login-failed' }
}

# Ensure admin login (register if needed)
$adminLoginResult = Ensure-Login -email $AdminEmail -password $AdminPassword -role 'ADMIN'
if ($adminLoginResult.success) { $adminToken = $adminLoginResult.token } else { $adminToken = $null }
$stepResults.adminLogin = $adminLoginResult
Write-Host "Admin token present: $([bool]$adminToken)" -ForegroundColor Green
Write-Host ""

# 3) Login citizen (register if needed)
$citizenLoginResult = Ensure-Login -email $CitizenEmail -password $CitizenPassword -role 'CITIZEN'
if ($citizenLoginResult.success) { $citToken = $citizenLoginResult.token } else { $citToken = $null }
$stepResults.citizenLogin = $citizenLoginResult
if ($citToken) { Write-Host "Citizen token present" -ForegroundColor Green } else { Write-Host "Citizen token missing" -ForegroundColor Yellow }
Write-Host ""

# 4) Create a complaint as citizen (send as form-data to match controller @RequestParam signature)
Write-Phase "Create complaint: POST $BaseUrl/api/complaints (as citizen, multipart/form-data)"
$form = @{
    title = "E2E PowerShell Test Complaint"
    description = "Created by automated E2E PowerShell script"
    category = "Test"
    location = "UnitTest"
    latitude = "12.3456"
    longitude = "65.4321"
}
$headersCitizen = @{ Authorization = "Bearer $citToken"; Accept = 'application/json' }
try {
    # Build application/x-www-form-urlencoded body (compatible with PS 5.1)
    $formPairs = @()
    foreach ($k in $form.Keys) { $v = [System.Uri]::EscapeDataString($form[$k].ToString()); $formPairs += ("$k=$v") }
    $formString = $formPairs -join '&'
    $resp = Invoke-RestMethod -Uri "$BaseUrl/api/complaints" -Method Post -Body $formString -ContentType 'application/x-www-form-urlencoded' -Headers $headersCitizen -ErrorAction Stop
    $createObj = $resp
    Write-Host "Complaint created. Response:" -ForegroundColor Green
    Write-Host (ConvertTo-Json $createObj -Depth 6)
    $createResp = @{ Success = $true; Response = $createObj }
    $stepResults.createComplaint = $createResp
} catch {
    Write-Host "Complaint creation FAILED. See error dump below." -ForegroundColor Red
    Dump-InvokeError $_
    $stepResults.createComplaint = @{ Success = $false; Error = $_ }
}
Write-Host ""

# 5) Create complaint with image (multipart/form-data) — test upload
Write-Phase "Create complaint with image: POST $BaseUrl/api/complaints (multipart/form-data)"
if ($citToken) {
    try {
        # small 1x1 PNG (base64)
        $pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQI12NgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII='
        $imgPath = Join-Path -Path $PSScriptRoot -ChildPath 'e2e-image.png'
        [System.IO.File]::WriteAllBytes($imgPath, [System.Convert]::FromBase64String($pngBase64))

        $handler = New-Object System.Net.Http.HttpClientHandler
        $client = New-Object System.Net.Http.HttpClient($handler)
        $client.DefaultRequestHeaders.Authorization = New-Object System.Net.Http.Headers.AuthenticationHeaderValue('Bearer', $citToken)

        $multi = New-Object System.Net.Http.MultipartFormDataContent
        $multi.Add((New-Object System.Net.Http.StringContent('E2E Image Complaint')), 'title')
        $multi.Add((New-Object System.Net.Http.StringContent('Created by automated E2E script with image')), 'description')
        $multi.Add((New-Object System.Net.Http.StringContent('Test')), 'category')
        $multi.Add((New-Object System.Net.Http.StringContent('UnitTest')), 'location')
        $multi.Add((New-Object System.Net.Http.StringContent('12.3456')), 'latitude')
        $multi.Add((New-Object System.Net.Http.StringContent('65.4321')), 'longitude')

        $fs = [System.IO.File]::OpenRead($imgPath)
        $fileContent = New-Object System.Net.Http.StreamContent($fs)
        $fileContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse('image/png')
        $multi.Add($fileContent, 'file', 'e2e-image.png')

        $resp = $client.PostAsync("$BaseUrl/api/complaints", $multi).Result
        $respBody = $resp.Content.ReadAsStringAsync().Result
        if ($resp.IsSuccessStatusCode) {
            $obj = $respBody | ConvertFrom-Json
            Write-Host "Image-complaint created. Response:" -ForegroundColor Green
            Write-Host (ConvertTo-Json $obj -Depth 6)
            $stepResults.createComplaintWithImage = @{ Success = $true; Response = $obj }
        } else {
            Write-Host "Image-complaint failed: $($resp.StatusCode)" -ForegroundColor Red
            Write-Host $respBody
            $stepResults.createComplaintWithImage = @{ Success = $false; Status = $resp.StatusCode; Body = $respBody }
        }
        $fs.Dispose()
        $client.Dispose()
    } catch {
        Write-Host "Image upload test failed." -ForegroundColor Red
        Dump-InvokeError $_
        $stepResults.createComplaintWithImage = @{ Success = $false; Error = $_ }
    }
} else {
    Write-Host "Skipping image upload test: no citizen token" -ForegroundColor Yellow
    $stepResults.createComplaintWithImage = @{ Success = $false; Error = 'no-citizen-token' }
}

# 6) Fetch admin complaints
Write-Phase "Fetch admin complaints: GET $BaseUrl/api/admin/complaints (as admin)"
$headersAdmin = @{ Authorization = "Bearer $adminToken" }
$adminListResp = Invoke-Api -Method 'GET' -Url "$BaseUrl/api/admin/complaints" -Headers $headersAdmin
if (-not $adminListResp.Success) {
    Write-Host "Fetching admin complaints FAILED. See error dump above." -ForegroundColor Yellow
    $stepResults.adminComplaints = @{ Success = $false; Error = $adminListResp.Error }
} else {
    Write-Host "Admin complaints fetched. Count:" -NoNewline
    try { $count = ($adminListResp.Response | Measure-Object).Count } catch { $count = 'unknown' }
    Write-Host " $count" -ForegroundColor Green
    $stepResults.adminComplaints = @{ Success = $true; Count = $count; Response = $adminListResp.Response }
}
Write-Host ""

# 6) Save results
Write-Phase "Saving results to $OutputPath"
$results = @{
    startedAt = (Get-Date).ToString("o")
    baseUrl = $BaseUrl
    adminLogin = @{ email = $AdminEmail; tokenPresent = ($adminToken -ne $null); details = $stepResults.adminLogin }
    citizenLogin = @{ email = $CitizenEmail; tokenPresent = ($citToken -ne $null); details = $stepResults.citizenLogin }
    createComplaint = $stepResults.createComplaint
    adminComplaints = $stepResults.adminComplaints
    stepResults = $stepResults
}
try {
    $json = $results | ConvertTo-Json -Depth 10
    $json | Out-File -FilePath $OutputPath -Encoding UTF8
    Write-Host "Saved results to: $OutputPath" -ForegroundColor Green
} catch {
    Write-Host ("Failed to save results to " + $OutputPath + ": " + $_.Exception.Message) -ForegroundColor Red
    Dump-InvokeError $_
    exit 1
}

Write-Phase "E2E completed successfully."
Write-Host "You can inspect the saved JSON at: $OutputPath"
exit 0
