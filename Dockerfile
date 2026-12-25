FROM node:24-alpine

ENV NODE_ENV=production PORT=8080 PISTENPLAN_DATEN=/daten
WORKDIR /app
COPY server.mjs Pistenplan.html ./

# Datenordner für den Benutzer "node" (UID 1000), der Server läuft ohne Root-Rechte
RUN chmod 644 server.mjs Pistenplan.html && mkdir -p /daten && chown node:node /daten
VOLUME /daten
USER node

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["node", "/app/server.mjs", "--gesund"]
CMD ["node", "server.mjs"]
