FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir pandas==2.2.3 openpyxl==3.1.5 xlrd==2.0.1
ENV PYTHONUNBUFFERED=1
