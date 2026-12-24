#!/bin/sh
set -eu
umask 077
if [ -n "${RAILWAY_SERVICE_ID:-}" ] && [ "${RAILWAY_VOLUME_MOUNT_PATH:-}" != "/data" ]; then
  echo 'Attach one persistent volume at /data before starting Shadow MD.' >&2
  exit 1
fi
mkdir -p /data
chown node:node /data
chmod 700 /data
exec gosu node "$@"
