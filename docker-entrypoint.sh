#!/bin/sh
set -e

# Ensure Render Persistent Disk mount path is writable by the non-root `node` user
mkdir -p /var/data /app/data
chown -R node:node /var/data /app/data

exec runuser -u node -- "$@"
