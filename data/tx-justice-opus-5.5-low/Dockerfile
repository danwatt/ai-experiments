FROM python:3.12-slim
# poppler-utils gives pdftotext, used to read the LBB cost report tables.
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir pandas==2.2.3 openpyxl==3.1.5 requests==2.32.3
ENV PYTHONUNBUFFERED=1
