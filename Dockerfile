FROM node:26.13.1-slim

WORKDIR /cygnus
COPY .next/standalone/server.js .next/standalone/package.json ./
COPY .next/standalone/.next/ .next/
COPY .next/standalone/node_modules/ node_modules/
COPY .next/standalone/content/ content/
COPY .next/standalone/public/ public/
COPY scripts/docker-entrypoint.sh scripts/

EXPOSE 3000

CMD ["sh", "scripts/docker-entrypoint.sh"]
