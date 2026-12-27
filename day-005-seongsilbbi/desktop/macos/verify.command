#!/bin/sh
# This verifier runs real AppKit and Keychain checks on the target Mac.
set -eu
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
[ "$(uname -s)" = Darwin ] || { echo 'UNVERIFIED: run this verifier on macOS.' >&2; exit 2; }
case "${1:-}" in ''|--live) ;; *) echo 'Usage: sh Diagnose.command [--live]' >&2; exit 2 ;; esac
root=$(CDPATH="" cd -- "$(dirname -- "$0")/../.." && pwd -P)
umask 077
output=${WORKLOG_VERIFY_OUTPUT:-$(mktemp -d "${TMPDIR:-/tmp}/worklog-verify.XXXXXX")}
mkdir -p "$output"
# macOS commonly exposes its temporary directory under /var or /tmp. Resolve
# that trusted parent here; the installer must still reject linked payloads.
output=$(CDPATH="" cd -- "$output" && pwd -P)
printf '진단 폴더: %s\n' "$output"
export WORKLOG_SCRIPTS_INSTALL_BASE="$output/install space 한글"
export WORKLOG_SCRIPTS_HOME="$output/profile"
export WORKLOG_DIAGNOSTIC_PROFILE="$WORKLOG_SCRIPTS_HOME"
export WORKLOG_DISABLE_UPDATE_CHECK=1 WORKLOG_DISABLE_STARTUP_PROMPT=1
target="$WORKLOG_SCRIPTS_INSTALL_BASE/app"
if [ -e "$WORKLOG_SCRIPTS_HOME" ] || [ -e "$WORKLOG_SCRIPTS_INSTALL_BASE" ] || [ -e "$output/verification.json" ]; then
    echo 'Choose a fresh WORKLOG_VERIFY_OUTPUT directory.' >&2
    exit 1
fi
if [ "${1:-}" != --live ]; then unset WORKLOG_QA_EMAIL WORKLOG_QA_PASSWORD; fi
phase=syntax
save_summary() {
    # Never copy the profile, native stderr or a path into the durable report.
    # An explicit test output keeps all writes inside the supplied directory.
    if [ -n "${WORKLOG_VERIFY_OUTPUT:-}" ]; then return 0; fi
    logs="$HOME/Library/Logs/DailyOddBuilds/WorklogScripts"
    mkdir -p "$logs" || return 1
    summary=$(mktemp "$logs/.diagnosis.XXXXXX") || return 1
    if cat "$output/verification.json" > "$summary" && mv -f "$summary" "$logs/last-diagnosis.json"; then
        printf '진단 요약: %s/last-diagnosis.json\n' "$logs"
    else
        rm -f "$summary"
        return 1
    fi
}
cleanup() {
    code=$?
    trap - EXIT HUP INT TERM
    set +e
    if [ -f "$target/desktop/macos/control.command" ]; then /bin/sh "$target/desktop/macos/control.command" stop || true; fi
    if [ "$code" -ne 0 ]; then
        detail=''
        case "$phase" in
            native|live)
                detail=$(grep -E '^\[Worklog\] [a-z-]{1,48}-failed( line=[0-9]+)?( code=-?[0-9]+)?$' \
                    "$output/$phase-diagnostic.log" 2>/dev/null | tail -n 1) ;;
        esac
        printf '{"passed":false,"platform":"macOS","phase":"%s","exitCode":%s,"detail":"%s"}\n' \
            "$phase" "$code" "$detail" > "$output/verification.json"
        printf 'FAIL (%s). 진단 폴더: %s\n' "$phase" "$output" >&2
    fi
    save_summary || printf '진단 요약을 복사하지 못했습니다. 결과 폴더: %s\n' "$output" >&2
    exit "$code"
}
trap cleanup EXIT
trap 'exit 130' HUP INT TERM
for file in "$root"/*.command "$root"/desktop/macos/*.command; do /bin/sh -n "$file"; done
phase=install
/bin/sh "$root/desktop/macos/install.command" --isolated
phase=crlf-update
crlf_source="$output/WorklogScripts preview (1)"
mkdir "$crlf_source"
cp -R "$target/." "$crlf_source/"
awk '{ sub(/\r$/, ""); printf "%s\r\n", $0 }' "$target/payload.sha256" > "$crlf_source/payload.sha256"
/bin/sh "$crlf_source/desktop/macos/install.command" --update --isolated
phase=native
result="$WORKLOG_SCRIPTS_HOME/verification.json"
/bin/sh "$target/desktop/macos/run.command" --diagnose >"$output/native-diagnostic.log" 2>&1
grep '"passed":true' "$result" >/dev/null || { echo "FAIL: see $output/native-diagnostic.log" >&2; exit 1; }
mv "$result" "$output/native-result.json"
if [ "${1:-}" = --live ]; then
    phase=live
    [ -n "${WORKLOG_QA_EMAIL:-}" ] && [ -n "${WORKLOG_QA_PASSWORD:-}" ] || { echo 'Set disposable WORKLOG_QA_EMAIL and WORKLOG_QA_PASSWORD.' >&2; exit 1; }
    /bin/sh "$target/desktop/macos/run.command" --verify >"$output/live-diagnostic.log" 2>&1
    grep '"passed":true' "$result" >/dev/null || { echo "FAIL: see $output/live-diagnostic.log" >&2; exit 1; }
    mv "$result" "$output/live-result.json"
    unset WORKLOG_QA_EMAIL WORKLOG_QA_PASSWORD
fi
phase=detached-launch
/bin/sh "$target/desktop/macos/run.command"
phase=update-restart
/bin/sh "$root/desktop/macos/install.command" --update --isolated
grep -Fx 'isolated' "$target/installed.txt" >/dev/null
/bin/sh "$target/desktop/macos/control.command" status | grep '"ready":true' >/dev/null
phase=stop
/bin/sh "$target/desktop/macos/control.command" stop
phase=uninstall
/bin/sh "$target/desktop/macos/install.command" --uninstall --isolated
[ ! -e "$target" ] || { echo 'FAIL: uninstall' >&2; exit 1; }
printf '{"passed":true,"platform":"macOS","os":"%s","architecture":"%s","liveRequested":%s,"checks":["LF and CRLF manifest install","spaces and duplicate-download folder name","native panel","Keychain","detached launch","update restart","uninstall"],"manualChecksRemaining":["Terminal app quit","Spaces/full screen","login startup","keyboard and drag"]}\n' "$(sw_vers -productVersion)" "$(uname -m)" "$(if [ "${1:-}" = --live ]; then echo true;else echo false;fi)" > "$output/verification.json"
echo "PASS: $output/verification.json"
