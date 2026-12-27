#!/bin/sh
set -eu
exec /bin/sh "$(/usr/bin/dirname -- "$0")/install.command" --uninstall
