#!/bin/sh
# 사용자별 설치. 관리자 권한이나 별도 런타임을 요구하지 않는다.
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
die() { printf '%s\n' "$1" >&2; exit 1; }

source_root=$(CDPATH='' cd -P -- "$(dirname -- "$0")/.." && pwd -P)
default_base="$HOME/Library/Application Support/DailyOddBuilds"
install_base=${CODEX_USAGE_SCRIPTS_INSTALL_BASE:-"$default_base"}
profile=${CODEX_USAGE_SCRIPTS_HOME:-"$default_base/CodexUsageMonitorScripts"}
case "$install_base" in /*) ;; *) die 'Use an absolute installation path.' ;; esac
while [ "$profile" != / ] && [ "${profile%/}" != "$profile" ]; do profile=${profile%/}; done
case "$profile/" in
    *'/../'*|*'/./'*|*'//'*) echo 'Use a normalized profile path.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Use an absolute profile path.' >&2; exit 1 ;;
esac
mkdir -p "$install_base"
install_base=$(CDPATH='' cd -P -- "$install_base" && pwd -P)
target="$install_base/CodexUsageMonitorScripts"
if [ -z "${CODEX_USAGE_SCRIPTS_INSTALL_BASE:-}" ]; then
    # 기존 프로필과 호환되는 표준 설치는 프로필 안의 app만 교체한다.
    [ ! -L "$target" ] || die 'Linked installation folders are unsupported.'
    mkdir -p "$target"
    target="$target/app"
fi
[ ! -L "$target" ] || die 'Linked installation folders are unsupported.'
case "$profile" in "$target"|"$target"/*) die 'Keep the profile outside the app folder.' ;; esac
# Check physical parents as well. An alias to the app must never become user data.
parent=$profile
while [ ! -d "$parent" ] && [ -n "$parent" ]; do
    [ ! -L "$parent" ] || die 'Linked profile path is unavailable.'
    parent=${parent%/*}
done
if [ -n "$parent" ]; then
    physical=$(CDPATH='' cd -P -- "$parent" && pwd -P)
    case "$physical" in "$target"|"$target"/*) die 'Keep the profile outside the app folder.' ;; esac
fi
export CODEX_USAGE_SCRIPTS_HOME="$profile"
agent="$HOME/Library/LaunchAgents/com.dailyoddbuilds.codex-usage-scripts.plist"
settings="$profile/settings.json"
startup=0
launch=0
language=''
uninstall=0
for option in "$@"; do
    case "$option" in
        --startup) startup=1 ;;
        --launch) launch=1 ;;
        --uninstall) uninstall=1 ;;
        --language=ko|--language=en|--language=zh|--language=ja) language=${option#--language=} ;;
        *) die 'Unknown install option. Use --launch, --startup, --language=ko|en|zh|ja or --uninstall.' ;;
    esac
done
owned_install() {
    [ -f "$1/installed.txt" ] && [ ! -L "$1/installed.txt" ] &&
        [ "$(head -n 1 "$1/installed.txt")" = 'CodexUsageMonitorScripts' ] &&
        [ "$(sed -n '2p' "$1/installed.txt")" = "$target" ]
}
owned_agent() {
    [ -f "$agent" ] && [ ! -L "$agent" ] || return 1
    # XML 이스케이프(& 등) 및 바이너리 plist도 경로 자체로 비교한다.
    if [ -x /usr/bin/plutil ]; then
        label=$(/usr/bin/plutil -extract Label raw -o - "$agent" 2>/dev/null) || return 1
        [ "$label" = 'com.dailyoddbuilds.codex-usage-scripts' ] || return 1
        program=$(/usr/bin/plutil -extract ProgramArguments.0 raw -o - "$agent" 2>/dev/null) || return 1
        [ "$program" = '/usr/bin/osascript' ] || return 1
        for index in 1 2 3 4; do
            case "$index" in
                1) expected=-l ;;
                2) expected=JavaScript ;;
                3) expected="$target/macos/Monitor.js" ;;
                4) expected=--startup ;;
            esac
            program=$(/usr/bin/plutil -extract "ProgramArguments.$index" raw -o - "$agent" 2>/dev/null) || return 1
            [ "$program" = "$expected" ] || return 1
        done
        if /usr/bin/plutil -extract ProgramArguments.5 xml1 -o - "$agent" >/dev/null 2>&1; then return 1; fi
        return 0
    else
        # An unparseable login item must be preserved.
        return 1
    fi
}

lock="$target.install-lock"
if ! mkdir "$lock" 2>/dev/null; then
    printf 'Another installation is running or was interrupted. Check the installation folder and lock: %s\n' "$lock" >&2
    exit 1
fi
# 잠금을 이번에 만든 경우에만 그 안의 임시 파일을 사용한다. 재사용된 PID의 백업을 건드리지 않는다.
stage="$lock/stage"
backup="$lock/backup"
manifest="$lock/payload.sha256"
committed=0
replaced=0
running=0
stopped=0
agent_changed=0
settings_changed=0
phase='checking installation'
restore_file() {
    if [ -f "$1" ]; then mv -f "$1" "$2"; else rm -f "$2"; fi
}
preserve_recovery() {
    # 응답이 늦은 모니터가 아직 파일을 쓰고 있을 수 있다. 이번 설치만의 백업을
    # 별도 위치로 분리하고 설치 잠금을 풀어, 확인 후 다시 설치할 수 있게 한다.
    recovery=$(mktemp -d "$target.recovery.XXXXXXXX") && mv "$lock" "$recovery/files" && lock="$recovery/files"
    printf 'Could not safely undo the installation. Check the monitor before retrying. Files preserved in %s\n' "$lock" >&2
    exit "$code"
}
cleanup() {
    code=$?
    trap - EXIT INT TERM HUP
    set +e
    if [ "$committed" -eq 0 ] && [ "$code" -ne 0 ]; then
        printf 'Installation failed while %s (code %s).\n' "$phase" "$code" >&2
        if [ "$replaced" -eq 1 ] && [ -e "$target" ]; then
            # 시작 확인이 지연된 살아 있는 앱의 파일은 교체하지 않는다.
            if [ "$phase" = 'starting the monitor' ] && { [ "$code" -eq 124 ] || [ "$code" -eq 130 ]; }; then preserve_recovery; fi
            if [ -e "$profile/instance.json" ] || [ -e "$profile/instance.lock" ] || ! owned_install "$target" || ! mv "$target" "$stage"; then preserve_recovery; fi
        fi
        if [ -d "$backup" ] && { [ -e "$target" ] || ! mv "$backup" "$target"; }; then
            preserve_recovery
        fi
        if [ "$agent_changed" -eq 1 ]; then restore_file "$lock/agent.plist" "$agent" || preserve_recovery; fi
        if [ "$settings_changed" -eq 1 ]; then restore_file "$lock/settings.json" "$settings" || preserve_recovery; fi
        if [ "$stopped" -eq 1 ] && [ "$running" -eq 1 ] && owned_install "$target"; then
            /bin/sh "$target/macos/run.command" || echo 'Previous version restored. Restart it manually.' >&2
        fi
    fi
    [ ! -d "$stage" ] || rm -rf -- "$stage"
    rm -f "$manifest" "$lock/agent.plist" "$lock/settings.json"
    rmdir "$lock" || printf 'Check remaining files in %s\n' "$lock" >&2
    exit "$code"
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

if [ -e "$target" ]; then
    owned_install "$target" || die 'Existing folder is not owned by this Scripts installation.'
fi
stop_monitor() {
    if [ -L "$profile/instance.json" ] || [ -L "$profile/instance.lock" ]; then die 'Linked monitor state is unsupported.'; fi
    [ -f "$profile/instance.json" ] || [ -e "$profile/instance.lock" ] || return 0
    # 신규 설치라면 검증한 임시 사본으로 오래된 상태인지 확인한다.
    # 실행 중인 포터블은 경로가 달라 종료하지 않는다.
    control="$target"
    if [ ! -d "$target" ]; then control="$stage"; fi
    phase='stopping the previous monitor'
    reply=$(/bin/sh "$control/macos/stop.command")
    if [ "$reply" != 'Monitor is not running' ]; then running=1; fi
    count=0
    while { [ -f "$profile/instance.json" ] || [ -e "$profile/instance.lock" ]; } && [ "$count" -lt 15 ]; do sleep 1; count=$((count+1)); done
    if [ -f "$profile/instance.json" ] || [ -e "$profile/instance.lock" ]; then die 'Monitor did not stop; files were not changed.'; fi
    stopped=1
}
if [ "$uninstall" -eq 1 ]; then
    [ -d "$target" ] || { echo 'Already removed.'; exit 0; }
    stop_monitor
    phase='removing the installed app'
    if owned_agent; then
        /bin/launchctl bootout "gui/$(id -u)/com.dailyoddbuilds.codex-usage-scripts" 2>/dev/null || true
        rm -f "$agent"
    fi
    # 제거 스크립트 자체를 실행 중인 경우에도 열린 디렉터리 이름을 바꾸지 않는다.
    if [ -L "$target" ] || ! owned_install "$target"; then die 'Installation changed during removal.'; fi
    rm -rf -- "$target"
    committed=1
    echo 'Removed. User settings were preserved.'
    exit 0
fi

phase='checking the package manifest'
[ -f "$source_root/payload.sha256" ] && [ ! -L "$source_root/payload.sha256" ] || die 'Use the complete packaged release.'
# LF, CRLF 및 마지막 개행 생략을 허용한다. macOS의 기본 대소문자 무시 파일시스템도 고려한다.
LC_ALL=C awk '
    { sub(/\r$/, ""); file = substr($0,67); key = tolower(file) }
    length(substr($0,1,64)) != 64 || substr($0,1,64) !~ /^[a-f0-9]+$/ || substr($0,65,2) != "  " ||
    file !~ /^[a-zA-Z0-9_][a-zA-Z0-9_.\/-]*$/ || file ~ /(\.\.|\/\/|\/\.|\/$)/ ||
    key ~ /^(windows\/|installed\.txt$|payload\.sha256$)/ || seen[key]++ {exit 1}
    {print}
' "$source_root/payload.sha256" > "$manifest" || die 'Unsafe manifest'
required="common/core.js common/updates.js defaults.json strings.json ui.json LICENSE \
docs/licenses/MIT.ko.txt docs/licenses/MIT.ja.txt docs/licenses/MIT.zh.txt \
assets/gp-chan-face.png assets/gp-chan-monitor.png \
macos/Monitor.js macos/Preferences.js macos/Settings.js macos/Setup.js macos/Update.js \
macos/install.command macos/once.command macos/remove-startup.command macos/run.command \
macos/settings.command macos/setup.command macos/stop.command macos/uninstall.command macos/update.command"
LC_ALL=C awk -v required="$required" '
    { found[$2]=1 }
    END {
        n = split(required, names, /[[:space:]]+/)
        for (i=1; i<=n; i++) if (!(names[i] in found)) { print "Incomplete payload: " names[i]; exit 1 }
    }
' "$manifest" >&2

phase='staging files'
mkdir "$stage"
mkdir -p "$stage/macos" "$stage/common" "$stage/assets" "$stage/docs/licenses"
for folder in macos common assets docs docs/licenses; do
    [ ! -L "$source_root/$folder" ] || die "Linked payload directory: $folder"
done
while IFS= read -r line; do
    file=${line#*  }
    case "$file" in
        */*) case "${file%/*}" in macos|common|assets|docs|docs/licenses) ;; *) die 'Unsafe manifest directory' ;; esac ;;
    esac
    src="$source_root/$file"
    [ -f "$src" ] && [ ! -L "$src" ] || die "Missing or linked payload file: $file"
    cp "$src" "$stage/$file"
done < "$manifest"
cp "$source_root/payload.sha256" "$stage/payload.sha256"

phase='verifying the staged files'
if command -v shasum >/dev/null 2>&1; then
    (cd "$stage" && shasum -a 256 -c "$manifest" >/dev/null) || die 'Checksum mismatch. Extract the complete ZIP again.'
elif [ -x /usr/bin/openssl ]; then
    cr=$(printf '\r')
    while IFS= read -r line; do
        file=${line#*  }
        actual=$(/usr/bin/openssl dgst -sha256 < "$stage/$file")
        actual=${actual%"$cr"}
        [ "${line%%  *}" = "${actual##* }" ] || die "Checksum mismatch: $file"
    done < "$manifest"
else
    die 'Cannot verify this package. No system SHA-256 tool is available.'
fi
chmod 755 "$stage"/macos/*.command
printf 'CodexUsageMonitorScripts\n%s\n' "$target" > "$stage/installed.txt"

register=$startup
if owned_agent; then register=1; fi
if [ "$register" -eq 1 ] && { [ -L "$agent" ] || { [ -e "$agent" ] && ! owned_agent; }; }; then
    die 'Startup belongs to a different copy. Remove its startup registration first.'
fi
stop_monitor
phase='replacing the app'
if [ -d "$target" ]; then mv "$target" "$backup"; fi
mv "$stage" "$target"
replaced=1
if [ "$register" -eq 1 ]; then
    phase='registering startup'
    if [ -f "$agent" ]; then cp -p "$agent" "$lock/agent.plist"; fi
    agent_changed=1
    /bin/sh "$target/macos/run.command" --register-startup
fi
if [ -n "$language" ] || [ "$startup" -eq 1 ]; then
    phase='saving installation preferences'
    mkdir -p "$profile"
    if [ -L "$settings" ] || { [ -e "$settings" ] && [ ! -f "$settings" ]; }; then die 'Cannot use this settings path.'; fi
    if [ -f "$settings" ]; then cp -p "$settings" "$lock/settings.json"; fi
    settings_changed=1
    /usr/bin/osascript -l JavaScript "$target/macos/Preferences.js" "$profile" "$target" "$language" "$startup"
fi
if [ "$running" -eq 1 ] || [ "$launch" -eq 1 ]; then
    phase='starting the monitor'
    /bin/sh "$target/macos/run.command"
fi
committed=1
[ ! -d "$backup" ] || rm -rf -- "$backup"
printf 'Installed at %s. Download files can now be removed.\n' "$target"
