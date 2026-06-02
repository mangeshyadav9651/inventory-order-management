# ── Stage 1: Build Stage ──────────────────────────────────────────────────────
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first (for better caching)
COPY package.json ./
RUN npm install

# Build environment variables (can be overridden during build time)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

# Copy code and build
COPY . .
RUN npm run build

# ── Stage 2: Production Stage ─────────────────────────────────────────────────
FROM nginx:1.25-alpine AS runtime

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build artifacts to Nginx server root
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
