. .\run_e2e.ps1

try {
    Write-Host 'Starting E2E (save outputs)'

    Write-Host '1) Citizen register-or-login'
    $citizen = Register-OrLogin 'citizen1@local' 'Citizen123!' 'Test Citizen' 'CITIZEN'
    $citizen.token | Out-File -FilePath 'e2e_citizen_token.txt' -Encoding utf8

    Write-Host '2) Create complaint (form)'
    $hdrCitizen = @{ Authorization = "Bearer $($citizen.token)" }
    $form = @{ title = 'E2E - Broken Streetlight'; description = 'Pole light non-functional for 3 days'; category = 'Electrical'; location = 'Main St near 5th' }
    $create = Invoke-RestMethod -Uri 'http://localhost:8080/api/complaints' -Method Post -Headers $hdrCitizen -Body $form -ContentType 'application/x-www-form-urlencoded' -ErrorAction Stop
    $create | ConvertTo-Json -Depth 6 | Out-File -FilePath 'e2e_complaint.json' -Encoding utf8
    $complaintId = $create.id

    Write-Host "Complaint ID: $complaintId"

    Write-Host '3) Admin register-or-login'
    $admin = Register-OrLogin 'e2e-admin@local' 'AdminPass123!' 'E2E Admin' 'ADMIN'
    $admin.token | Out-File -FilePath 'e2e_admin_token.txt' -Encoding utf8

    Write-Host 'Ensure officer exists (create if needed)'
    Ensure-OfficerExists $admin.token 'Electrical Officer' 'electro@local' 'Officer123!' 'Electrical'

    Write-Host '4) Assign complaint to Electrical'
    $hdrAdmin = @{ Authorization = "Bearer $($admin.token)" }
    $assignBody = @{ department = 'Electrical' } | ConvertTo-Json
    $assign = Invoke-RestMethod -Uri "http://localhost:8080/api/admin/complaints/$complaintId/assign" -Method Put -Headers $hdrAdmin -Body $assignBody -ContentType 'application/json' -ErrorAction Stop
    $assign | ConvertTo-Json -Depth 6 | Out-File -FilePath 'e2e_assign.json' -Encoding utf8

    Write-Host '5) Officer login and fetch assigned'
    $offLogin = Invoke-RestMethod -Uri 'http://localhost:8080/api/officer/login' -Method Post -Body (@{ email = 'electro@local'; password = 'Officer123!' } | ConvertTo-Json) -ContentType 'application/json' -ErrorAction Stop
    $offLogin | ConvertTo-Json -Depth 4 | Out-File -FilePath 'e2e_officer_login.json' -Encoding utf8

    $offToken = $offLogin.token
    $hdrOff = @{ Authorization = "Bearer $offToken" }
    $assigned = Invoke-RestMethod -Uri 'http://localhost:8080/api/officer/assigned' -Method Get -Headers $hdrOff -ErrorAction Stop
    $assigned | ConvertTo-Json -Depth 8 | Out-File -FilePath 'e2e_officer_assigned.json' -Encoding utf8

    Write-Host 'E2E complete. Files written:'
    Write-Host ' - e2e_citizen_token.txt'
    Write-Host ' - e2e_complaint.json'
    Write-Host ' - e2e_admin_token.txt'
    Write-Host ' - e2e_assign.json'
    Write-Host ' - e2e_officer_login.json'
    Write-Host ' - e2e_officer_assigned.json'
} catch {
    Write-Host 'E2E failed:'
    Write-Error $_
    exit 1
}