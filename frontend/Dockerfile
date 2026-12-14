FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

FROM base AS development
# The source tree is bind-mounted in development while node_modules lives in
# a named volume. Reconcile that volume with package-lock.json on every start.
CMD ["sh", "-c", "npm ci && npm run dev"]

FROM base AS builder
RUN npm run build

FROM nginx:1.27-alpine AS production
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
