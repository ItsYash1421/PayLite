#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
set -a
source ../.env
set +a
exec k6 run --summary-export results/summary.json "$@" payments.js
