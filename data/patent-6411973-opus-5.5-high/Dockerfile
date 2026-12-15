FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir beautifulsoup4==4.12.3
WORKDIR /work
