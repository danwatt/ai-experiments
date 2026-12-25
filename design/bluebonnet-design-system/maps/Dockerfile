FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends unzip ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir pyshp==2.3.1 shapely==2.0.6 numpy==2.1.3 scipy==1.14.1
ENV PYTHONUNBUFFERED=1
WORKDIR /work/maps
