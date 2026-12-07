#!/usr/bin/env bash
# ==============================================================================
# SCRIPT KIỂM THỬ SỨC KHỎE 10 CONTAINERS DOCKER (BASH)
# ==============================================================================

echo -e "\n🔍 [SMOKE TEST] Bắt đầu kiểm tra trạng thái 10 Containers Microservices..."

endpoints=(
  "http://localhost:5000/api/health|API Gateway (Port 5000)"
  "http://localhost:5001/health|Identity Service (Port 5001)"
  "http://localhost:5002/health|Catalog Service (Port 5002)"
  "http://localhost:5003/health|Itinerary Service (Port 5003)"
  "http://localhost:5004/health|Booking Service (Port 5004)"
  "http://localhost:5005/health|Payment Service (Port 5005)"
  "http://localhost:5000/api/v1/system/topology|Microservices Topology"
  "http://localhost:80|Frontend Nginx UI (Port 80)"
  "http://localhost:5050|pgAdmin 4 PostgreSQL UI (Port 5050)"
  "http://localhost:8081|Mongo Express MongoDB UI (Port 8081)"
  "http://localhost:8082|Redis Commander UI (Port 8082)"
  "http://localhost:8083|Adminer Universal DB UI (Port 8083)"
)

all_passed=true

for item in "${endpoints[@]}"; do
  url="${item%%|*}"
  name="${item##*|}"
  
  status_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 3 "$url" || echo "000")
  if [ "$status_code" -eq 200 ]; then
    echo -e "  \033[32m✔ [OK]\033[0m $name: Status 200"
  else
    echo -e "  \033[31m✖ [FAIL]\033[0m $name: Status $status_code"
    all_passed=false
  fi
done

if [ "$all_passed" = true ]; then
  echo -e "\n\033[32m🎉 [SUCCESS] Toàn bộ hệ thống 10 Containers hoạt động hoàn hảo!\033[0m\n"
else
  echo -e "\n\033[33m⚠️ [NOTE] Hãy đảm bảo đã chạy: docker compose up -d trước khi test.\033[0m\n"
fi

