FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils curl ca-certificates unzip \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir openpyxl==3.1.5 pyshp==2.3.1
WORKDIR /work
