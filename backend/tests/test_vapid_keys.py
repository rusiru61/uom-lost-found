from cryptography.hazmat.primitives import serialization
from py_vapid import Vapid

from scripts.generate_vapid_keys import _b64, generate


def test_generated_keys_are_read_correctly_by_the_push_library():
    public, private = generate()

    vapid = Vapid.from_string(private)
    derived = _b64(
        vapid.public_key.public_bytes(
            serialization.Encoding.X962,
            serialization.PublicFormat.UncompressedPoint,
        )
    )

    assert derived == public