# Use Node.js LTS version
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Expose port (if needed for HTTP endpoints in future)
# EXPOSE 3000

# Set environment to production
ENV NODE_ENV=production

# Run the server
CMD ["npm", "start"]