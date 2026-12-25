"""Run from the project root with python -m unittest backend.test_inference_cache."""
import os
from pathlib import Path
import unittest
from unittest.mock import Mock, patch

import numpy as np
from redis import RedisError

from backend.inference_cache import InferenceCache, open_cache, TTL


class CacheTests(unittest.TestCase):
    def setUp(self):
        self.client = Mock()
        self.cache = InferenceCache(self.client, b'x' * 32, b'weights')
        self.inputs = np.array([[1, 2], [3, 4]], dtype=np.float32)
        self.key = self.cache.key(self.inputs)
        self.scores = np.array([[.6, .1, .1, .1, .1], [.1, .1, .1, .1, .6]], dtype=np.float32)
        self.masks = np.zeros((2, 224, 224), dtype=np.uint8)
        self.masks[1] = 123

    def test_encrypted_round_trip_and_expiry(self):
        self.cache.write(self.key, self.scores, self.masks)
        call = self.client.set.call_args
        self.assertEqual(call.kwargs, {'ex': TTL})
        self.assertNotIn(self.scores.tobytes(), call.args[1])
        self.client.get.return_value = call.args[1]
        scores, masks = self.cache.read(self.key, 2)
        np.testing.assert_array_equal(scores, self.scores)
        np.testing.assert_array_equal(masks, self.masks)
        # Even a valid value placed at a different key must miss.
        self.assertIsNone(self.cache.read(self.cache.key(self.inputs[::-1]), 2))
        self.client.get.return_value = call.args[1][:-1] + bytes([call.args[1][-1] ^ 1])
        self.assertIsNone(self.cache.read(self.key, 2))

    def test_order_mode_and_model_are_isolated(self):
        other = InferenceCache(self.client, b'x' * 32, b'new weights')
        self.assertEqual(len({self.key, self.cache.key(self.inputs[::-1]),
                              self.cache.key(self.inputs[:1]), other.key(self.inputs)}), 4)

    def test_unavailable_redis_and_backoff(self):
        self.client.get.side_effect = RedisError("offline")
        self.assertIsNone(self.cache.read(self.key, 2))
        self.cache.write(self.key, self.scores, self.masks)
        self.client.set.assert_not_called()
        self.assertIsNone(self.cache.read(self.key, 2))
        self.client.get.assert_called_once()

    def test_optional(self):
        with patch.dict(os.environ, {"REDIS_URL": ""}):
            self.assertIsNone(open_cache(Path("unused")))
        with patch.dict(os.environ, {"REDIS_URL": "wrong", "RETINASCOPE_CACHE_KEY": "invalid"}):
            self.assertIsNone(open_cache(Path("unused")))


if __name__ == "__main__":
    unittest.main()
