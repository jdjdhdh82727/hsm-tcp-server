FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache wget

RUN wget -O /app/server.js \
  https://raw.githubusercontent.com/jdjdhdh82727/hsm-tcp-server/refs/heads/main/server.js

ENV HOST=0.0.0.0
ENV PORT=4000

EXPOSE 4000

CMD ["node", "server.js"]
