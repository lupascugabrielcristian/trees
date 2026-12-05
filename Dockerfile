FROM node:24-alpine

WORKDIR /app

# Install dependencies first for better layer caching.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the app and build the frontend.
COPY . .
RUN npm run build

ENV NODE_ENV=production

EXPOSE 4173

# `npm start` runs `vite preview`, which serves the built app.
CMD ["npm", "run", "start"]
