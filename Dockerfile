FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
ENV PORT=8080 DATA_FILE=/data/times.json
# svazek přebírá vlastníka složky, jinak by do něj uživatel node nemohl zapsat
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 8080
USER node
CMD ["node", "server/server.js"]
