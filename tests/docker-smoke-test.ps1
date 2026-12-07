# ==============================================================================
# SCRIPT KIỂM THỬ SỨC KHỎE 10 CONTAINERS DOCKER
# ==============================================================================

Write-Host "`n🔍 [SMOKE TEST] Bắt đầu kiểm tra trạng thái 10 Containers Microservices..." -ForegroundColor Cyan

$endpoints = @(
    @{ Name = "API Gateway (Port 5000)"; Url = "http://localhost:5000/api/health" },
    @{ Name = "Identity Service (Port 5001)"; Url = "http://localhost:5001/health" },
    @{ Name = "Catalog Service (Port 5002)"; Url = "http://localhost:5002/health" },
    @{ Name = "Itinerary Service (Port 5003)"; Url = "http://localhost:5003/health" },
    @{ Name = "Booking Service (Port 5004)"; Url = "http://localhost:5004/health" },
    @{ Name = "Payment Service (Port 5005)"; Url = "http://localhost:5005/health" },
    @{ Name = "Microservices Topology"; Url = "http://localhost:5000/api/v1/system/topology" },
    @{ Name = "Frontend Nginx UI (Port 80)"; Url = "http://localhost:80" },
    @{ Name = "pgAdmin 4 PostgreSQL UI (Port 5050)"; Url = "http://localhost:5050" },
    @{ Name = "Mongo Express MongoDB UI (Port 8081)"; Url = "http://localhost:8081" },
    @{ Name = "Redis Commander UI (Port 8082)"; Url = "http://localhost:8082" },
    @{ Name = "Adminer Universal DB UI (Port 8083)"; Url = "http://localhost:8083" }
)

$allPassed = $true

foreach ($ep in $endpoints) {
    try {
        $res = Invoke-WebRequest -Uri $ep.Url -Method Get -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop
        if ($res.StatusCode -eq 200) {
            Write-Host "  ✔ [OK] $($ep.Name): Status 200" -ForegroundColor Green
        } else {
            Write-Host "  ✖ [WARN] $($ep.Name): Status $($res.StatusCode)" -ForegroundColor Yellow
            $allPassed = $false
        }
    } catch {
        Write-Host "  ✖ [FAILED] $($ep.Name) chưa phản hồi ($($_.Exception.Message))" -ForegroundColor Red
        $allPassed = $false
    }
}

if ($allPassed) {
    Write-Host "`n🎉 [SUCCESS] Toàn bộ hệ thống 10 Containers hoạt động hoàn hảo!`n" -ForegroundColor Green
} else {
    Write-Host "`n⚠️ [NOTE] Hãy đảm bảo đã chạy: docker compose up -d trước khi test.`n" -ForegroundColor Yellow
}

