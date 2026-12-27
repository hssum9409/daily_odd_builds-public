#!/bin/sh
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
source_root=$(CDPATH="" cd -- "$(dirname -- "$0")/../.." && pwd -P)
action=install
startup=0
launch=0
isolated=0
for option in "$@"; do
    case "$option" in
        --uninstall) action=uninstall ;;
        --update) action=update ;;
        --startup) startup=1 ;;
        --launch) launch=1 ;;
        --isolated) isolated=1 ;;
        *) echo 'Unknown installation option' >&2; exit 1 ;;
    esac
done

fail() { printf '%s\n' "$1" >&2; exit 1; }
plain() {
    # Traverse with shell expansion. A separate dirname process per ancestor per
    # file made even a small package very slow on some systems.
    check=$1
    while [ -n "$check" ] && [ "$check" != / ]; do
        if [ -L "$check" ]; then echo 'Linked installation path' >&2; return 1; fi
        case "$check" in */*) check=${check%/*} ;; *) break ;; esac
    done
}
owned() {
    [ -f "$target/installed.txt" ] && [ ! -L "$target/installed.txt" ] &&
        [ "$(head -n 1 "$target/installed.txt")" = WorklogScripts ] &&
        [ "$(sed -n '2p' "$target/installed.txt")" = "$target" ]
}
if [ "$isolated" -eq 1 ]; then
    [ -n "${WORKLOG_SCRIPTS_INSTALL_BASE:-}" ] && [ -n "${WORKLOG_SCRIPTS_HOME:-}" ] ||
        fail 'An isolated installation requires a separate installation and profile directory.'
fi
base=${WORKLOG_SCRIPTS_INSTALL_BASE:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
profile=${WORKLOG_SCRIPTS_HOME:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
while [ "$profile" != / ] && [ "${profile%/}" != "$profile" ]; do profile=${profile%/}; done
case "$profile/" in
    *'/../'*|*'/./'*|*'//'*) echo 'Use a normalized profile path.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Use an absolute profile path.' >&2; exit 1 ;;
esac
case "$base" in /*) ;; *) fail 'Use an absolute installation path.' ;; esac
plain "$profile"
export WORKLOG_SCRIPTS_HOME="$profile"
plain "$base"
mkdir -p "$base"
base=$(CDPATH="" cd -- "$base" && pwd -P)
plain "$base"
target="$base/app"
case "$profile" in "$target"|"$target"/*) fail 'Keep the profile outside the app folder.' ;; esac
agent="$HOME/Library/LaunchAgents/com.dailyoddbuilds.worklog-scripts.plist"
lock="$base/install-lock"
work=''
committed=0
running=0
swapped=0
phase=prepare
require_idle() {
    if [ -e "$profile/instance.lock" ] || [ -L "$profile/instance.lock" ]; then
        echo '성실삐가 시작 또는 종료 중입니다. 잠시 후 Start.command로 상태를 확인한 뒤 다시 시도해 주세요.' >&2
        return 1
    fi
}
stop_owned() {
    [ -d "$target" ] || return 0
    owned || { echo 'Wrong installation owner' >&2; return 1; }
    if [ ! -f "$profile/instance.json" ]; then require_idle; return $?; fi
    # Discard a dead PID, then verify the still-live record belongs to this root.
    # Use this installer's helper, including when replacing an older preview.
    /bin/sh "$source_root/desktop/macos/control.command" status >/dev/null || return 1
    if [ ! -f "$profile/instance.json" ]; then require_idle; return $?; fi
    WORKLOG_READY_ROOT="$target" /usr/bin/osascript -l JavaScript "$source_root/desktop/macos/ready.js" --owner >/dev/null || return 1
    /bin/sh "$source_root/desktop/macos/control.command" stop || return 1
    require_idle
}
remove_target() {
    plain "$target" && owned && rm -rf -- "$target"
}
cleanup() {
    code=$?
    trap - EXIT HUP INT TERM
    set +e
    recover=1
    if [ "$committed" -eq 0 ]; then
        if [ "$code" -ne 0 ]; then printf '성실삐 설치 중단 (%s)\n' "$phase" >&2; fi
        if [ "$swapped" -eq 1 ]; then
            # A timed out or interrupted launch may still be opening Keychain.
            # Keep both trees when no process has confirmed shutdown.
            if [ "$phase" = launch ] && { [ "$code" -eq 124 ] || [ "$code" -eq 130 ]; }; then
                recover=0
            elif stop_owned && remove_target; then
                echo '새 버전의 시작을 확인하지 못했습니다.' >&2
            else
                recover=0
            fi
        fi
        # A signal may arrive after mv but before the next assignment. Never
        # discard a previous installation on the strength of a shell flag.
        if [ -n "$work" ] && [ -d "$work/previous" ] && [ "$recover" -eq 1 ]; then
            if [ ! -e "$target" ] && mv "$work/previous" "$target"; then
                echo '이전 버전의 파일을 복원했습니다.' >&2
                if [ "$running" -eq 1 ]; then
                    printf '복원 전 시작 로그: %s/startup.previous.log\n' "$profile" >&2
                    /bin/sh "$target/desktop/macos/run.command" || echo '복원된 앱을 다시 시작하지 못했습니다.' >&2
                fi
            else
                recover=0
            fi
        fi
    fi
    if [ "$recover" -eq 0 ]; then
        printf '실행 중인 앱 또는 복구 파일을 보존했습니다. 확인할 위치: %s\n' "$work" >&2
        if [ "$code" -eq 0 ]; then code=1; fi
    else
        case "$work" in "$base"/.install.??????) plain "$work" && rm -rf -- "$work" ;; esac
    fi
    rmdir "$lock"
    exit "$code"
}
mkdir "$lock" 2>/dev/null || fail "다른 설치가 진행 중이거나 잠금 폴더가 남아 있습니다. $lock"
trap cleanup EXIT
trap 'exit 130' HUP INT TERM
plain "$target"
if [ -e "$target" ]; then
    owned || fail 'Existing folder is not owned by Worklog Scripts'
    if [ "$(sed -n '3p' "$target/installed.txt")" = isolated ]; then
        isolated=1
    elif [ "$isolated" -eq 1 ]; then
        fail 'Will not replace a standard installation during diagnostics.'
    fi
fi
if [ "$action" = uninstall ]; then
    phase=uninstall
    if [ ! -d "$target" ]; then committed=1; echo 'Already removed'; exit 0; fi
    stop_owned
    if [ "$isolated" -eq 0 ] && [ -f "$agent" ] && [ ! -L "$agent" ]; then
        result=$(WORKLOG_AGENT_PATH="$agent" WORKLOG_AGENT_ROOT="$target" WORKLOG_AGENT_HOME="$profile" WORKLOG_AGENT_SOURCE="$source_root" \
            /usr/bin/osascript -l JavaScript "$source_root/desktop/macos/startup.js" remove)
        if [ "$result" = removed ]; then
            /bin/launchctl bootout "gui/$(id -u)/com.dailyoddbuilds.worklog-scripts" 2>/dev/null || true
        fi
    fi
    remove_target
    committed=1
    echo 'Removed. Account and local settings preserved.'
    exit 0
fi

phase=manifest
manifest="$source_root/payload.sha256"
[ -f "$manifest" ] && [ ! -L "$manifest" ] || fail 'Extract the complete packaged release'
work=$(mktemp -d "$base/.install.XXXXXX")
stage="$work/new"
mkdir -p "$stage/config" "$stage/desktop/assets" "$stage/desktop/macos"
# Only these flat directories and these entry points belong in a Mac release.
# Match whole names before passing anything to cp or shasum.
required='Install.command Start.command Stop.command Show.command Refresh.command
Status.command Update.command Uninstall.command Diagnose.command
desktop/macos/Runtime.js desktop/macos/Core.js desktop/macos/Widget.js
desktop/macos/StartupConsent.js desktop/macos/Settings.js desktop/macos/Update.js
desktop/macos/ready.js desktop/macos/startup.js desktop/macos/install.command
desktop/macos/run.command desktop/macos/control.command desktop/macos/verify.command
config/firebase.json desktop/themes.json desktop/updates.js release.json
desktop/assets/Nunito-Bold.ttf desktop/assets/Nunito-ExtraBold.ttf
desktop/assets/NanumSquareRoundR.ttf desktop/assets/NanumSquareRoundB.ttf
desktop/assets/NanumSquareRoundEB.ttf desktop/assets/robot.png
desktop/assets/LICENSE-Fluent-Emoji.txt desktop/assets/OFL-Nunito.txt
desktop/assets/OFL-NanumSquareRound.txt'
allowed=" LICENSE desktop/README.md desktop/assets/app.ico desktop/assets/README.md "
for file in $required; do allowed="$allowed$file "; done
seen=' '
cr=$(printf '\r')
while IFS= read -r line || [ -n "$line" ]; do
    line=${line%"$cr"}
    hash=${line%%  *}
    file=${line#*  }
    [ "${#hash}" -eq 64 ] || fail 'Invalid checksum entry'
    case "$hash" in *[!0-9a-f]*) fail 'Invalid checksum entry' ;; esac
    case "$file" in ''|*[!a-zA-Z0-9_./-]*) fail 'Unsafe payload' ;; esac
    case "$allowed" in *" $file "*) ;; *) fail 'Unsafe payload' ;; esac
    case "$seen" in *" $file "*) fail 'Duplicate payload entry' ;; esac
    plain "$source_root/$file"
    [ -f "$source_root/$file" ] || fail "Incomplete payload: $file"
    seen="$seen$file "
    printf '%s  %s\n' "$hash" "$file"
done < "$manifest" > "$work/checksums"
for required_file in $required; do
    case "$seen" in *" $required_file "*) ;; *) fail "Incomplete payload: $required_file" ;; esac
done

phase=copy
for dir in . config desktop desktop/macos desktop/assets; do
    set --
    for file in $seen; do
        case "$file" in */*) parent=${file%/*} ;; *) parent=. ;; esac
        if [ "$dir" = "$parent" ]; then set -- "$@" "$source_root/$file"; fi
    done
    if [ "$#" -gt 0 ]; then cp "$@" "$stage/$dir/"; fi
done
cp "$manifest" "$stage/payload.sha256"
# Check the bytes that will actually be installed. One shasum invocation avoids
# starting Perl for every file and the sanitized list has LF even for older ZIPs.
phase=checksum
if [ -x /usr/bin/shasum ]; then
    (cd -- "$stage" && /usr/bin/shasum -a 256 -c < "$work/checksums" >/dev/null) || fail 'Checksum mismatch'
elif [ -x /usr/bin/openssl ]; then
    while IFS= read -r line; do
        file=${line#*  }
        actual=$(/usr/bin/openssl dgst -sha256 < "$stage/$file")
        actual=${actual%"$cr"}
        [ "${actual##* }" = "${line%%  *}" ] || fail "Checksum mismatch: $file"
    done < "$work/checksums"
else
    fail 'No SHA-256 verification tool available'
fi
chmod u+x "$stage"/*.command "$stage"/desktop/macos/*.command
mode=standard
if [ "$isolated" -eq 1 ]; then mode=isolated; fi
printf 'WorklogScripts\n%s\n%s\n' "$target" "$mode" > "$stage/installed.txt"

phase=stop
if [ -d "$target" ]; then
    if [ -f "$profile/instance.json" ]; then running=1; fi
    stop_owned
elif [ -f "$profile/instance.json" ]; then
    # Do not replace a portable copy or a different installation sharing this profile.
    /bin/sh "$stage/desktop/macos/control.command" status >/dev/null
    [ ! -f "$profile/instance.json" ] || fail '다른 폴더에서 성실삐가 실행 중입니다. 먼저 종료해 주세요.'
fi
require_idle
phase=replace
if [ -d "$target" ]; then
    mv "$target" "$work/previous"
fi
mv "$stage" "$target"
swapped=1
if [ "$launch" -eq 1 ] || [ "$running" -eq 1 ] || { [ "$isolated" -eq 0 ] && [ "$action" = install ]; }; then
    phase=launch
    if [ "$startup" -eq 1 ]; then export WORKLOG_DISABLE_STARTUP_PROMPT=1; fi
    /bin/sh "$target/desktop/macos/run.command"
fi
# Do not change a login item until the new app has passed its startup check.
if [ "$startup" -eq 1 ] && [ "$isolated" -eq 0 ]; then
    phase=login-item
    plain "$agent"
    mkdir -p "$HOME/Library/LaunchAgents"
    WORKLOG_AGENT_PATH="$agent" WORKLOG_AGENT_ROOT="$target" WORKLOG_AGENT_HOME="$profile" \
        /usr/bin/osascript -l JavaScript "$target/desktop/macos/startup.js"
fi
committed=1
echo "Installed Worklog Scripts: $target"
