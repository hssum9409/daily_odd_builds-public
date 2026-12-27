#!/bin/sh
set -eu
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
root=$(CDPATH='' cd -P -- "$(dirname -- "$0")/.." && pwd -P)
if [ ! -r "$root/payload.sha256" ] || [ ! -r "$root/macos/install.command" ]; then
    echo 'Extract the entire installer ZIP, including the CodexUsageMonitorScripts folder.' >&2
    exit 1
fi
cancel() { echo 'Installation cancelled.'; exit 0; }
if [ "${1:-}" = '--terminal' ]; then
    # AppKit 설치창을 열 수 없을 때도 라이선스와 시작 등록은 각각 직접 선택한다.
    cr=$(printf '\r')
    printf 'Language (ko/en/zh/ja) [ko]: '
    IFS= read -r language || cancel
    language=${language%"$cr"}
    language=${language:-ko}
    case "$language" in
        ko|zh|ja) license="$root/docs/licenses/MIT.$language.txt" ;;
        en) license="$root/LICENSE" ;;
        *) echo 'Unsupported language.' >&2; exit 1 ;;
    esac
    [ -s "$license" ] || { echo 'Missing license. Extract the entire installer ZIP.' >&2; exit 1; }
    cat "$license"
    printf '\nAccept the license and install? [y/N] '
    IFS= read -r answer || cancel
    case "${answer%"$cr"}" in y|Y|yes|YES) ;; *) cancel ;; esac
    printf 'Start automatically at login? [y/N] '
    IFS= read -r answer || cancel
    case "${answer%"$cr"}" in y|Y|yes|YES) startup=true ;; *) startup=false ;; esac
elif choice=$(/usr/bin/osascript -l JavaScript "$root/macos/Setup.js" "$root"); then
    [ -n "$choice" ] || cancel
    # Setup.js가 반환하는 두 필드만 수용한다. 일부만 일치한 문자열로 동의를 추측하지 않는다.
    parsed=$(printf '%s\n' "$choice" | LC_ALL=C awk '
        { line = line $0 " " }
        END {
            gsub(/[[:space:]]*:[[:space:]]*/, ":", line)
            gsub(/[[:space:]]*,[[:space:]]*/, ",", line)
            if (line !~ /^[[:space:]]*\{[[:space:]]*"language":"(ko|en|zh|ja)","startup":(true|false)[[:space:]]*\}[[:space:]]*$/ &&
                line !~ /^[[:space:]]*\{[[:space:]]*"startup":(true|false),"language":"(ko|en|zh|ja)"[[:space:]]*\}[[:space:]]*$/) exit
            gsub(/[:,]/, " ", line)
            gsub(/[{}"]/, "", line); gsub(/[[:space:]]+/, " ", line); $0 = line
            if ($1=="language") print $2, $4
            else print $4, $2
        }')
    [ -n "$parsed" ] || { echo 'Invalid installation dialog response. No files were installed.' >&2; exit 1; }
    language=${parsed% *}
    startup=${parsed#* }
else
    code=$?
    echo 'Cannot open or complete the installation dialog. See the error above.' >&2
    echo 'For the text installer, run /bin/sh ./Install.command --terminal from the extracted folder.' >&2
    exit "$code"
fi
set -- --launch "--language=$language"
if [ "$startup" = true ]; then set -- "$@" --startup; fi
echo 'Installing Codex Usage Monitor...'
exec /bin/sh "$root/macos/install.command" "$@"
