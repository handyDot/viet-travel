# ========================================================
# DOCKERFILE CHO API GATEWAY & 5 MICROSERVICES (NODE.JS)
# ========================================================
FROM node:20-alpine

WORKDIR /app

# Sao chép các tệp package.json
COPY package*.json ./

# Cài đặt dependencies
RUN npm install --omit=dev

# Sao chép toàn bộ mã nguồn
COPY . .

# Mở cổng API Gateway và Swagger UI
EXPOSE 5000

ENV NODE_ENV=production
ENV PORT=5000

# Khởi chạy API Gateway chuẩn SOA
CMD ["node", "services/api-gateway/index.js"]
