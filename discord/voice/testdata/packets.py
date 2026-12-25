"""Writes packets.json: voice packets made with OpenSSL and libsodium, one for each encryption mode.

They carry what this package never sends but others may: a contributing source, a header extension
and padding. Run: pip install cryptography pynacl && python3 discord/voice/testdata/packets.py
"""
import json
import pathlib
import struct

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from nacl.bindings import crypto_aead_xchacha20poly1305_ietf_encrypt

key = bytes(range(32))
media = b"a voice frame"
# Version 2 with padding, an extension and one CSRC; the extension is one word long.
header = struct.pack(">BBHIII", 0xB1, 0x78, 513, 66051, 77, 88) + struct.pack(">HH", 0xBEDE, 1)
payload = bytes([0x10, 0xFF, 0, 0]) + media + bytes([0, 0, 3])
counter = struct.pack(">I", 7)

aes = AESGCM(key).encrypt(counter + bytes(8), payload, header)
xchacha = crypto_aead_xchacha20poly1305_ietf_encrypt(payload, header, counter + bytes(20), key)
packets = {
    "key": key.hex(),
    "media": media.hex(),
    "aes": (header + aes + counter).hex(),
    "xchacha": (header + xchacha + counter).hex(),
}
pathlib.Path(__file__).with_name("packets.json").write_text(json.dumps(packets) + "\n")
