FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends curl unzip ca-certificates python3 gdal-bin && rm -rf /var/lib/apt/lists/*
RUN npm install -g mapshaper@0.6 topojson-server@3 topojson-simplify@3 topojson-client@3
WORKDIR /work
