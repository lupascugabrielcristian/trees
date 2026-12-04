FROM node:24-alpine

WORKDIR /app

# Install dependencies first for better layer caching.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the app and build the frontend.
COPY . .
RUN npm run build

ENV NODE_ENV=production
# grove.db lives outside the app directory so it can persist on a mounted volume.
ENV GROVE_DB=/data/grove.db

EXPOSE 4173

# `npm start` runs `vite preview`, which serves dist/ and the /api/grove SQLite API.
CMD ["npm", "run", "start"]
