FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates unzip \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir pyshp==2.3.1
ENV PYTHONUNBUFFERED=1
WORKDIR /work
