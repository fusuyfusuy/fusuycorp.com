#!/usr/bin/env python3
"""
DEPRECATED: bundle-genesis-payload.py
------------------------------------
This script is deprecated. It previously created unencrypted plaintext payloads
in src/data/genesisPayload.ts, which bypassed the token-keyed RC4 stream cipher
and cryptographic token validation required by the Rabbithole ARG and /proc gate.

Use scripts/encrypt-genesis-payload.py instead.
Invoking this script will automatically forward execution to scripts/encrypt-genesis-payload.py.
"""

import sys
import subprocess
from pathlib import Path

def main():
    print("⚠️  [DEPRECATION WARNING]: bundle-genesis-payload.py is deprecated.")
    print("   Redirecting execution to scripts/encrypt-genesis-payload.py to ensure encrypted payload generation...\n")
    encrypt_script = Path(__file__).resolve().parent / "encrypt-genesis-payload.py"
    result = subprocess.run([sys.executable, str(encrypt_script)] + sys.argv[1:])
    sys.exit(result.returncode)

if __name__ == "__main__":
    main()
