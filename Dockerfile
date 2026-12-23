FROM node:24-alpine

ARG GIT_COMMIT=unknown

ENV NODE_ENV=production
ENV GIT_COMMIT=${GIT_COMMIT}

LABEL org.opencontainers.image.source="https://github.com/pawarharsh05/nodejs-eks-cicd" \
      org.opencontainers.image.revision="${GIT_COMMIT}"

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node src ./src

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http = require('node:http'); const request = http.get('http://127.0.0.1:3000/health', (response) => { response.resume(); response.on('end', () => process.exit(response.statusCode === 200 ? 0 : 1)); }); request.on('error', () => process.exit(1));"

CMD ["node", "src/app.js"]
