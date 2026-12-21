FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS base
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit
USER node
FROM base AS demo
COPY c5-*.mjs c5-*.js c5-*.css c5-panel.html c5.webmanifest creator5.svg *.ps1 c5-*.py LICENSE NOTICE THIRD_PARTY.md ./
ENV C5_CONTAINER_DEMO=1
CMD ["node","c5-demo.mjs"]
FROM mcr.microsoft.com/powershell:7.5-debian-12@sha256:7ab5bd5ca6f95a3351fa0c6a1205237d57048c94542355aab55519a0861a9b25 AS shell
FROM base AS live
USER root
COPY --from=shell /opt/microsoft/powershell/7 /opt/microsoft/powershell/7
ENV POWERSHELL_TELEMETRY_OPTOUT=1 DOTNET_CLI_TELEMETRY_OPTOUT=1 HOME=/tmp
RUN apt-get update && apt-get install -y --no-install-recommends libicu72 libgssapi-krb5-2 libssl3 ca-certificates python3 ffmpeg && rm -rf /var/lib/apt/lists/* && ln -s /opt/microsoft/powershell/7/pwsh /usr/local/bin/pwsh && pwsh -NoProfile -Command '$PSVersionTable.PSVersion'
COPY c5-*.mjs c5-*.js c5-*.css c5-panel.html c5.webmanifest creator5.svg *.ps1 c5-*.py LICENSE NOTICE THIRD_PARTY.md ./
USER node
CMD ["node","c5-panel.mjs"]
