FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node frontend/public ./frontend/public
COPY --chown=node:node server ./server
USER node
EXPOSE 3000
CMD ["node", "server/index.mjs"]
