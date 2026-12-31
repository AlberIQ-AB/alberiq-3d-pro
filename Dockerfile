FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS base
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit
USER node
FROM base AS demo
COPY c5-*.mjs c5-*.js c5-*.css c5-panel.html c5.webmanifest creator5.svg *.ps1 *.py LICENSE NOTICE THIRD_PARTY.md ./
ENV C5_CONTAINER_DEMO=1
CMD ["node","c5-demo.mjs"]
# Select only the requested architecture with BuildKit. Use the upstream release digests.
FROM scratch AS archive-amd64
ADD --checksum=sha256:8c0150127a24e1d2058b725d205fde9c64217934f9ff7bb1b5e14ccc68a2d798 https://github.com/PowerShell/PowerShell/releases/download/v7.6.11/powershell-7.6.11-linux-x64.tar.gz /pwsh.tar.gz
FROM scratch AS archive-arm64
ADD --checksum=sha256:92e565d57588b625d3f086b94101bc5b1250cc22d07f50b02b1f7313fee7ebb0 https://github.com/PowerShell/PowerShell/releases/download/v7.6.11/powershell-7.6.11-linux-arm64.tar.gz /pwsh.tar.gz
FROM archive-${TARGETARCH} AS archive
FROM base AS shell
USER root
COPY --from=archive /pwsh.tar.gz /tmp/pwsh.tar.gz
RUN mkdir -p /opt/microsoft/powershell/7 && tar -xzf /tmp/pwsh.tar.gz --no-same-owner -C /opt/microsoft/powershell/7 && chmod 755 /opt/microsoft/powershell/7/pwsh
FROM base AS live
USER root
COPY --from=shell /opt/microsoft/powershell/7 /opt/microsoft/powershell/7
ENV POWERSHELL_TELEMETRY_OPTOUT=1 DOTNET_CLI_TELEMETRY_OPTOUT=1 HOME=/tmp
RUN apt-get update && apt-get install -y --no-install-recommends libicu72 libgssapi-krb5-2 libssl3 ca-certificates python3 ffmpeg && rm -rf /var/lib/apt/lists/* && ln -s /opt/microsoft/powershell/7/pwsh /usr/local/bin/pwsh && pwsh -NoProfile -NonInteractive -Command 'if ($PSVersionTable.PSVersion.ToString() -ne "7.6.11") { exit 1 }'
COPY c5-*.mjs c5-*.js c5-*.css c5-panel.html c5.webmanifest creator5.svg *.ps1 *.py LICENSE NOTICE THIRD_PARTY.md ./
USER node
CMD ["node","c5-panel.mjs"]
