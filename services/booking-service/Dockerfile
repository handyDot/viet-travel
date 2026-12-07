# ==========================================
# Dockerfile: Booking Service (Port 5004)
# PostgreSQL booking_db - Orders & Event Producer
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy shared libraries and service code
COPY services/shared ./services/shared
COPY services/booking-service ./services/booking-service

WORKDIR /app/services/booking-service

ENV NODE_ENV=production
ENV STANDALONE=true
ENV PORT=5004

EXPOSE 5004

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5004/health || exit 1

CMD ["node", "index.js"]

