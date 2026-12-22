FROM node:24-slim
WORKDIR /app
COPY index.html core.js analytics.js portfolio.js learn.js placement.js app.js inbox.js calendar.js readers.js vault.js sync.js validate.js sw.js server.cjs ./
RUN mkdir /data && chown node:node /data
ENV DATA_DIR=/data PORT=8090
USER node
EXPOSE 8090
CMD ["node","server.cjs"]
