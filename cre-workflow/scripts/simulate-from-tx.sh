#!/usr/bin/env sh
set -eu

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <FraudReported-tx-hash> [event-index] [--broadcast]" >&2
  exit 2
fi

TX_HASH=$1
shift
EVENT_INDEX=0
if [ "$#" -gt 0 ] && [ "$1" != "--broadcast" ]; then
  EVENT_INDEX=$1
  shift
fi

case "$TX_HASH" in
  0x*) ;;
  *) echo "Transaction hash must start with 0x" >&2; exit 2 ;;
esac
HASH_BODY=${TX_HASH#0x}
if [ "${#HASH_BODY}" -ne 64 ]; then
  echo "Transaction hash must contain 32 bytes (64 hex characters)" >&2
  exit 2
fi
case "$HASH_BODY" in
  *[!0123456789abcdefABCDEF]*) echo "Transaction hash must be hexadecimal" >&2; exit 2 ;;
esac

case "$EVENT_INDEX" in
  ''|*[!0-9]*) echo "Event index must be a non-negative integer" >&2; exit 2 ;;
esac
for ARG in "$@"; do
  if [ "$ARG" != "--broadcast" ]; then
    echo "Unexpected argument: $ARG" >&2
    echo "Usage: $0 <FraudReported-tx-hash> [event-index] [--broadcast]" >&2
    exit 2
  fi
done

cre workflow simulate . \
  --target staging-settings \
  --non-interactive \
  --trigger-index 0 \
  --evm-tx-hash "$TX_HASH" \
  --evm-event-index "$EVENT_INDEX" \
  "$@"
