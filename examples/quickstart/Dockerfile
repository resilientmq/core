FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS package
WORKDIR /build
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --ignore-scripts
COPY CHANGELOG.md LICENSE README.md ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build && mkdir /pack && npm pack --pack-destination /pack

FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
WORKDIR /app
COPY --from=package /pack /pack
RUN npm install --omit=dev /pack/*.tgz
COPY examples/quickstart/*.mjs ./
USER node
