# ==========================================
# Dockerfile: Catalog Service (Port 5002)
# MongoDB catalog_db - Hotels, Restaurants, Destinations
# ==========================================
FROM node:20-alpine

WORKDIR /app

# Copy dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy shared libraries and service code
COPY services/shared ./services/shared
COPY services/catalog-service ./services/catalog-service

WORKDIR /app/services/catalog-service

ENV NODE_ENV=production
ENV STANDALONE=true
ENV PORT=5002

EXPOSE 5002

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5002/health || exit 1

CMD ["node", "index.js"]

