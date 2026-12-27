#!/bin/sh
# 설치본과 포터블 모두 현재 스크립트가 들어 있는 폴더를 기준으로 실행한다.
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
SCRIPT_DIR=$(CDPATH='' cd -P -- "$(dirname -- "$0")" && pwd -P)
CODEX_USAGE_SCRIPTS_ROOT=$(dirname -- "$SCRIPT_DIR")
export CODEX_USAGE_SCRIPTS_ROOT
unset CODEX_USAGE_SCRIPTS_LAUNCH_DIR
cd -- "$CODEX_USAGE_SCRIPTS_ROOT"
require_files() {
    for required in "$@"; do
        [ -r "$required" ] && [ -f "$required" ] || {
            printf 'Missing or unreadable %s. Extract the entire ZIP before opening the command.\n' "$required" >&2
            exit 1
        }
    done
}
require_files macos/Monitor.js common/core.js defaults.json strings.json ui.json
if [ "$#" -eq 0 ]; then set -- --reopen; fi
case "$1" in
    --once|--stop|--register-startup|--remove-startup)
        exec /usr/bin/osascript -l JavaScript "$SCRIPT_DIR/Monitor.js" "$@" ;;
esac
require_files macos/Settings.js macos/Update.js common/updates.js
case "$1" in
    --foreground)
        shift
        exec /usr/bin/osascript -l JavaScript "$SCRIPT_DIR/Monitor.js" "$@" ;;
    *)
        # 이전 실행의 instance.json이나 오래된 로그는 이번 실행의 성공 증거가 아니다.
        profile=${CODEX_USAGE_SCRIPTS_HOME:-"$HOME/Library/Application Support/DailyOddBuilds/CodexUsageMonitorScripts"}
        case "$profile" in /*) ;; *) echo 'Use an absolute profile path.' >&2; exit 1 ;; esac
        mkdir -p "$profile"
        export CODEX_USAGE_SCRIPTS_HOME="$profile"
        for log in "$profile/startup.log" "$profile/startup.previous.log"; do
            if [ -L "$log" ] || { [ -e "$log" ] && [ ! -f "$log" ]; }; then
                echo 'Cannot use a linked or non-file startup log.' >&2; exit 1
            fi
        done
        if [ -f "$profile/startup.log" ]; then
            mv -f "$profile/startup.log" "$profile/startup.previous.log"
        fi
        receipt=$(mktemp -d "$profile/.launch.XXXXXXXX")
        export CODEX_USAGE_SCRIPTS_LAUNCH_DIR="$receipt"
        trap 'rm -f "$receipt/result"; rmdir "$receipt" 2>/dev/null || :' EXIT
        trap 'exit 130' INT TERM
        /usr/bin/nohup /usr/bin/osascript -l JavaScript "$SCRIPT_DIR/Monitor.js" "$@" </dev/null >"$profile/startup.log" 2>&1 &
        child=$!
        # 첫 이벤트 처리 또는 이미 실행 중인 프로세스로의 전달까지만 기다린다.
        # 지연된 자식을 강제 종료하지 않고, 실패 시 실제 종료 코드와 로그 위치를 보인다.
        count=0
        while [ ! -s "$receipt/result" ] && kill -0 "$child" 2>/dev/null && [ "$count" -lt 120 ]; do
            sleep 0.1
            count=$((count + 1))
        done
        status=''
        if [ -s "$receipt/result" ]; then IFS= read -r status < "$receipt/result" || :; fi
        case "$status" in
            ready|forwarded) exit 0 ;;
            waiting) echo 'Monitor is ready. Open Codex or ChatGPT to see usage.'; exit 0 ;;
        esac
        code=1
        if kill -0 "$child" 2>/dev/null; then
            code=124
            echo 'Monitor startup was not confirmed in time. The process may still be starting.' >&2
        else
            wait "$child" || code=$?
            printf 'Monitor exited before it was ready (code %s).\n' "$code" >&2
        fi
        printf 'Startup details: %s/startup.log\n' "$profile" >&2
        exit "$code"
        ;;
esac
