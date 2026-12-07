FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
ENV PORT=8080 DATA_FILE=/data/times.json
VOLUME /data
EXPOSE 8080
USER node
CMD ["node", "server/server.js"]
