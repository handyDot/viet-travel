# ==========================================
# Dockerfile: Payment Service (Port 5005)
# PostgreSQL payment_db - Transactions & Event Consumer
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy shared libraries and service code
COPY services/shared ./services/shared
COPY services/payment-service ./services/payment-service

WORKDIR /app/services/payment-service

ENV NODE_ENV=production
ENV STANDALONE=true
ENV PORT=5005

EXPOSE 5005

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5005/health || exit 1

CMD ["node", "index.js"]

