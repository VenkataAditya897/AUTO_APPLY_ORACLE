"""
Encryption utilities for sensitive user data (e.g. GROQ API keys).

Uses Fernet symmetric encryption (AES-128-CBC + HMAC-SHA256).
The secret key must be stored in the environment as ENCRYPTION_KEY.

To generate a new key (run once):
    from cryptography.fernet import Fernet
    print(Fernet.generate_key().decode())
"""
import os
from cryptography.fernet import Fernet, InvalidToken


def _get_fernet() -> Fernet:
    """Return a Fernet instance using the ENCRYPTION_KEY env variable."""
    key = os.getenv("ENCRYPTION_KEY")
    if not key:
        raise RuntimeError(
            "ENCRYPTION_KEY is not set in environment. "
            "Generate one with: python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
        )
    return Fernet(key.encode())


def encrypt_value(plaintext: str) -> str:
    """Encrypt a string and return the ciphertext as a URL-safe string."""
    f = _get_fernet()
    token = f.encrypt(plaintext.encode())
    return token.decode()


def decrypt_value(ciphertext: str) -> str:
    """Decrypt a ciphertext string and return the original plaintext."""
    f = _get_fernet()
    try:
        plaintext = f.decrypt(ciphertext.encode())
        return plaintext.decode()
    except InvalidToken:
        raise ValueError("Failed to decrypt value: invalid token or wrong key.")
