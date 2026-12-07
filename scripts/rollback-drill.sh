#!/usr/bin/env bash
# Staging rollback drill: deploy A, deploy a checkpoint B, redeploy A, then restore B.
set -euo pipefail
cd "$(dirname "$0")/.."
PREVIEW="https://arocha27.github.io/rui-rocha-redesign/"

wait_for_stamp() {
  local want="$1"
  for i in $(seq 1 40); do
    got=$(curl -sS --max-time 20 "$PREVIEW" | grep -o 'build [0-9a-f]*' | head -1 | awk '{print $2}')
    if [ "$got" = "$want" ]; then echo "preview now serving $want (poll $i)"; return 0; fi
    sleep 6
  done
  echo "TIMEOUT waiting for $want (last: $got)"; return 1
}

A=$(git rev-parse --short HEAD)
echo "A=$A"
npm run deploy:preview >/dev/null
wait_for_stamp "$A"

git commit -q --allow-empty -m "chore: staging rollback checkpoint B"
B=$(git rev-parse --short HEAD)
echo "B=$B"
npm run deploy:preview >/dev/null
wait_for_stamp "$B"

echo "--- rolling back to $A ---"
git checkout -q "$A"
npm run deploy:preview >/dev/null
wait_for_stamp "$A"

echo "--- restoring $B ---"
git checkout -q main
npm run deploy:preview >/dev/null
wait_for_stamp "$B"

echo "ROLLBACK DRILL PASS: $A -> $B -> $A -> $B"
