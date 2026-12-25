FROM pytorch/pytorch:2.10.0-cuda13.0-cudnn9-runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libsndfile1 \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV PIP_BREAK_SYSTEM_PACKAGES=1

COPY ops/demucs/requirements.txt /tmp/requirements.txt
RUN python -m pip install --upgrade pip \
    && python -m pip install --no-cache-dir -r /tmp/requirements.txt \
    && python -m pip install --no-cache-dir \
       torchaudio==2.10.0 \
       --index-url https://download.pytorch.org/whl/cu130 \
    && python -m pip install --no-cache-dir demucs torchcodec

COPY scripts/demucs_separate.py /app/demucs_separate.py
COPY ops/demucs/app.py /app/app.py

ENV SHARED_TEMP=/shared-temp
ENV DEMUCS_SCRIPT=/app/demucs_separate.py
ENV CUDA_VISIBLE_DEVICES=0

CMD ["python", "/app/app.py"]
