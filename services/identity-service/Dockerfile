# ==========================================
# Dockerfile: Identity Service (Port 5001)
# PostgreSQL identity_db - Auth & RBAC
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy shared libraries and service code
COPY services/shared ./services/shared
COPY services/identity-service ./services/identity-service

WORKDIR /app/services/identity-service

ENV NODE_ENV=production
ENV STANDALONE=true
ENV PORT=5001

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5001/health || exit 1

CMD ["node", "index.js"]

