#!/usr/bin/env bash
# macOS / Linux: ./setup.sh [--voice]   (same as: python3 kit.py setup [--voice])
cd "$(dirname "$0")" && exec python3 kit.py setup "$@"
