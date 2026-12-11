#!/usr/bin/env bash
set -euo pipefail

# Upload a single file via FTP PUT (no sync, no deletes).
# Requires: FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, FTP_SERVER_DIR
# Usage: scripts/ftp-put-one-file.sh <local-file> <remote-basename>

LOCAL_FILE="${1:?local file path required}"
REMOTE_NAME="${2:?remote basename required}"

if [ ! -f "${LOCAL_FILE}" ]; then
  echo "Local file not found: ${LOCAL_FILE}" >&2
  exit 1
fi

SERVER="${FTP_SERVER:?FTP_SERVER is required}"
USER="${FTP_USERNAME:?FTP_USERNAME is required}"
PASS="${FTP_PASSWORD:?FTP_PASSWORD is required}"
DIR="${FTP_SERVER_DIR:?FTP_SERVER_DIR is required}"

ENC_USER="$(node -e "console.log(encodeURIComponent(process.argv[1]))" "${USER}")"
ENC_PASS="$(node -e "console.log(encodeURIComponent(process.argv[1]))" "${PASS}")"

REMOTE_DIR="${DIR%/}"
TARGET="ftp://${ENC_USER}:${ENC_PASS}@${SERVER}${REMOTE_DIR}/${REMOTE_NAME}"

echo "FTP PUT (single file only): ${LOCAL_FILE} -> ${REMOTE_DIR}/${REMOTE_NAME}"
curl --ftp-pasv -T "${LOCAL_FILE}" "${TARGET}"