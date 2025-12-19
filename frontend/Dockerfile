FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY index.html ./

# Copy source code
COPY src ./src

# Install dependencies
RUN npm ci

# Build frontend
RUN npm run build

# The built files will be copied to backend container
# This is a build-only stage

