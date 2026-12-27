#!/bin/sh
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
root=$(CDPATH="" cd -- "$(dirname -- "$0")/../.." && pwd -P)
profile=${WORKLOG_SCRIPTS_HOME:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
while [ "$profile" != / ] && [ "${profile%/}" != "$profile" ]; do profile=${profile%/}; done
case "$profile/" in
    *'/../'*|*'/./'*|*'//'*) echo 'Use a normalized profile path.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Use an absolute profile path.' >&2; exit 1 ;;
esac
foreground=0
if [ "${1:-}" = --foreground ]; then foreground=1; shift; fi
case "${1:-}" in
    --verify|--diagnose)
        # Route direct diagnostic invocations through the same isolated verifier.
        if [ "${WORKLOG_DIAGNOSTIC_PROFILE:-}" != "$profile" ]; then
            if [ "$1" = --verify ]; then exec /bin/sh "$root/desktop/macos/verify.command" --live; fi
            exec /bin/sh "$root/desktop/macos/verify.command"
        fi
        foreground=1 ;;
esac
for file in release.json config/firebase.json desktop/themes.json desktop/macos/Runtime.js desktop/macos/Widget.js \
    desktop/macos/Settings.js desktop/macos/StartupConsent.js desktop/macos/Core.js desktop/macos/ready.js; do
    if [ ! -f "$root/$file" ] || [ ! -r "$root/$file" ]; then
        printf '파일을 읽을 수 없습니다. ZIP 전체를 새 폴더에 풀어 주세요. (%s)\n' "$file" >&2
        exit 1
    fi
done
export WORKLOG_SCRIPTS_ROOT="$root" WORKLOG_SCRIPTS_HOME="$profile"
mkdir -p "$profile"
if [ "$foreground" -eq 1 ]; then exec /usr/bin/osascript -l JavaScript "$root/desktop/macos/Runtime.js" "$@"; fi

# The caller's working directory can disappear after install.
cd -- "$root"
log="$profile/startup.log"
for path in "$log" "$profile/startup.previous.log"; do
    if [ -L "$path" ] || { [ -e "$path" ] && [ ! -f "$path" ]; }; then
        echo 'Cannot use a linked or non-file startup log.' >&2
        exit 1
    fi
done
if [ -f "$log" ]; then mv -f "$log" "$profile/startup.previous.log"; fi
/usr/bin/nohup /usr/bin/osascript -l JavaScript "$root/desktop/macos/Runtime.js" "$@" </dev/null >"$log" 2>&1 &
child=$!
count=0
while kill -0 "$child" 2>/dev/null && [ "$count" -lt 30 ]; do
    if [ -f "$profile/status.json" ] &&
        WORKLOG_READY_PID="$child" WORKLOG_READY_ROOT="$root" /usr/bin/osascript -l JavaScript "$root/desktop/macos/ready.js" >/dev/null 2>&1 &&
        kill -0 "$child" 2>/dev/null; then
        exit 0
    fi
    sleep 1
    count=$((count + 1))
done
if kill -0 "$child" 2>/dev/null; then
    code=124
    echo '성실삐 시작 확인 시간이 초과됐습니다. Keychain 권한 요청과 진단 결과를 확인해 주세요.' >&2
else
    code=0
    wait "$child" || code=$?
    # A zero exit before the first heartbeat also means startup failed.
    printf '성실삐가 시작 중 종료됐습니다 (종료 코드 %s).\n' "$code" >&2
fi
if [ -r "$log" ]; then
    # Only print our fixed diagnostic markers. The raw native log stays private.
    grep -E '^\[Worklog\] [a-z-]+( line=[0-9]+)?( code=-?[0-9]+)?$' "$log" | tail -n 3 >&2
fi
printf '시작 로그: %s\n' "$log" >&2
if [ "$code" -eq 0 ]; then exit 1; fi
exit "$code"
