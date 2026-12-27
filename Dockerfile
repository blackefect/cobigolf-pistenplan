FROM node:24-alpine

LABEL org.opencontainers.image.source="https://github.com/blackefect/cobigolf-pistenplan" \
      org.opencontainers.image.title="Pistenplan Cobigolf Essen-Vogelheim" \
      org.opencontainers.image.description="Interaktiver Pistenplan mit Verwaltung, Benutzern und PDF"

ENV NODE_ENV=production PORT=8080 PISTENPLAN_DATEN=/daten
WORKDIR /app
COPY server ./server
COPY Pistenplan.html ./

# Der Server läuft ohne Root-Rechte als Benutzer "node" (UID 1000), nur /daten ist beschreibbar.
RUN chmod -R a+rX /app && mkdir -p /daten && chown node:node /daten
VOLUME /daten
USER node

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["node", "server/start.mjs", "--gesund"]
CMD ["node", "server/start.mjs"]
