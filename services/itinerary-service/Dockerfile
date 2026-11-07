# ==========================================
# Dockerfile: Itinerary Service (Port 5003)
# MongoDB itinerary_db - AI Planner & Circuit Breaker
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy shared libraries and service code
COPY services/shared ./services/shared
COPY services/itinerary-service ./services/itinerary-service

WORKDIR /app/services/itinerary-service

ENV NODE_ENV=production
ENV STANDALONE=true
ENV PORT=5003

EXPOSE 5003

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5003/health || exit 1

CMD ["node", "index.js"]

