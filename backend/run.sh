#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
uvicorn app:app --reload --port 8000
