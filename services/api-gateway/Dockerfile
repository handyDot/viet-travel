# ==========================================
# Dockerfile: API Gateway (Port 5000)
# Swagger UI / OpenAPI, Reverse Proxy Routing & Tracing
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy root dependency definitions
COPY package*.json ./
RUN npm install --omit=dev

# Copy documentation, shared modules, and services
COPY docs ./docs
COPY services ./services

WORKDIR /app/services/api-gateway

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

CMD ["node", "index.js"]
