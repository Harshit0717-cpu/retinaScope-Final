"""Short-lived, private cache for scores and attention masks only."""
import hashlib
import hmac
import logging
import os
import time
from pathlib import Path

import numpy as np
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from redis import Redis, RedisError
from redis.backoff import NoBackoff
from redis.retry import Retry

logger = logging.getLogger("uvicorn.error")
TTL = 600
PIXELS = 224 * 224
CLASSES = 5


def open_cache(checkpoint: Path):
    """Called once per worker. Misconfiguration must not prevent startup."""
    url = os.getenv("REDIS_URL", "").strip()
    if not url:
        return None
    try:
        configured = os.getenv("RETINASCOPE_CACHE_KEY", "").strip()
        secret = bytes.fromhex(configured) if configured else os.urandom(32)
        if len(secret) != 32:
            raise ValueError("Expected a 32-byte cache secret")
        with checkpoint.open("rb") as weights:
            version = hashlib.file_digest(weights, "sha256").digest()
        client = Redis.from_url(
            url, socket_connect_timeout=0.15, socket_timeout=0.15,
            retry=Retry(NoBackoff(), 0), max_connections=12,
        )
        return InferenceCache(client, secret, version)
    except (ValueError, TypeError, OSError, RedisError):
        logger.warning("Invalid Redis configuration. Continuing without caching.")
        return None


class InferenceCache:
    def __init__(self, client, secret: bytes, version: bytes):
        self.client = client
        self._signing_key = hmac.digest(secret, b"lookup:" + version, "sha256")
        self._cipher = AESGCM(hmac.digest(secret, b"values:" + version, "sha256"))
        self._retry_at = 0.0

    def key(self, inputs: np.ndarray) -> str:
        # Ordered normalized inputs distinguish single, dual, and swapped eyes.
        # Bump the schema prefix for changes to model or explanation semantics.
        digest = hmac.digest(self._signing_key, inputs.tobytes(), "sha256")
        return f"retinascope:v1:{len(inputs)}:{digest.hex()}"

    def _unavailable(self):
        self._retry_at = time.monotonic() + 15
        logger.warning("Redis unavailable. Bypassing the screen cache for 15 seconds.")

    def read(self, key: str, count: int):
        if time.monotonic() < self._retry_at:
            return None
        try:
            data = self.client.get(key)
            expected = count * (CLASSES * 4 + PIXELS)
            if not isinstance(data, bytes) or len(data) != expected + 28:
                return None
            # Authenticate the lookup key as well, so a misplaced entry cannot
            # produce another screening's result. Never deserialize pickles.
            raw = self._cipher.decrypt(data[:12], data[12:], key.encode())
            scores = np.frombuffer(raw, "<f4", count * CLASSES).reshape(count, CLASSES)
            masks = np.frombuffer(raw, np.uint8, offset=scores.nbytes).reshape(count, 224, 224)
            if not (np.isfinite(scores).all() and (scores >= 0).all()
                    and (scores <= 1).all() and np.allclose(scores.sum(axis=1), 1)):
                return None
            return scores, masks
        except (InvalidTag, ValueError):
            return None
        except (RedisError, OSError, TypeError):
            self._unavailable()
            return None

    def write(self, key: str, scores: np.ndarray, masks: np.ndarray):
        if time.monotonic() < self._retry_at:
            return
        raw = scores.astype("<f4", copy=False).tobytes() + masks.tobytes()
        nonce = os.urandom(12)
        value = nonce + self._cipher.encrypt(nonce, raw, key.encode())
        try:
            self.client.set(key, value, ex=TTL)
        except (RedisError, OSError, ValueError, TypeError):
            self._unavailable()
