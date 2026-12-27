#!/bin/sh
SCRIPT_DIR=$(CDPATH='' cd -P -- "$(/usr/bin/dirname -- "$0")" && pwd -P) || exit 1
exec /bin/sh "$SCRIPT_DIR/run.command" --remove-startup
