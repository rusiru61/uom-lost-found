"""Make a key pair for Web Push.

Run from the backend/ folder:   python -m scripts.generate_vapid_keys

Put the three printed lines in backend/.env, and in your host's settings with a
separate pair for production. Keep the private key secret. Don't change the pair
later: every device that turned notifications on would have to do it again.
"""

import base64

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def generate() -> tuple[str, str]:
    """Returns (public_key, private_key) as URL-safe text."""
    key = ec.generate_private_key(ec.SECP256R1())

    private = _b64(
        key.private_bytes(
            serialization.Encoding.DER,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        )
    )
    public = _b64(
        key.public_key().public_bytes(
            serialization.Encoding.X962,
            serialization.PublicFormat.UncompressedPoint,
        )
    )
    return public, private


if __name__ == "__main__":
    public, private = generate()
    print(f"VAPID_PUBLIC_KEY={public}")
    print(f"VAPID_PRIVATE_KEY={private}")
    print("VAPID_SUBJECT=mailto:you@example.com")