FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates ffmpeg gosu tini && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev --ignore-scripts --no-audit && npm cache clean --force
COPY --chown=node:node . .
RUN chown node:node /app
ENV NODE_ENV=production SHADOW_HOME=/data
ENTRYPOINT ["/usr/bin/tini","--","sh","/app/cloud-start.sh"]
CMD ["node","index.js"]
