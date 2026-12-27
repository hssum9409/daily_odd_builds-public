#!/bin/sh
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
profile=${WORKLOG_SCRIPTS_HOME:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
while [ "$profile" != / ] && [ "${profile%/}" != "$profile" ]; do profile=${profile%/}; done
case "$profile/" in
    *'/../'*|*'/./'*|*'//'*) echo 'Use a normalized profile path.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Use an absolute profile path.' >&2; exit 1 ;;
esac
action=${1:-status}
case "$action" in show|stop|refresh|status) ;; *) echo 'Unknown command' >&2; exit 1 ;; esac
instance="$profile/instance.json"
# Never send a signal to a PID read from disk. Only test whether it exists.
process_id=''
instance_id=''
if [ -f "$instance" ]; then
    record=$(cat "$instance")
    process_id=$(printf '%s\n' "$record" | sed -n 's/.*"pid":[[:space:]]*\([0-9][0-9]*\).*/\1/p')
    instance_id=$(printf '%s\n' "$record" | sed -n 's/.*"instanceId":[[:space:]]*"\([a-zA-Z0-9-][a-zA-Z0-9-]*\)".*/\1/p')
    case "$instance_id" in *[!a-zA-Z0-9-]*) echo 'Invalid instance ID' >&2; exit 1 ;; esac
    case "$process_id" in
        ''|0*|1|*[!0-9]*) echo 'Invalid instance record. Files were preserved.' >&2; exit 1 ;;
    esac
    if ! kill -0 "$process_id" 2>/dev/null; then
        # A simultaneous start may have replaced this file. Leave its state alone.
        if [ -f "$instance" ] && [ "$(cat "$instance" 2>/dev/null)" = "$record" ]; then
            rm -f "$instance" "$profile/status.json"
        fi
        process_id=''
    fi
fi
fresh_status() {
    # A hung process (or a reused PID) can leave an old ready:true on disk.
    # Read one atomic snapshot, including when the timer replaces the file.
    [ -f "$profile/status.json" ] || return 1
    state=$(cat "$profile/status.json" 2>/dev/null) || return 1
    printf '%s\n' "$state" | grep -Eq "\"pid\":[[:space:]]*$process_id([,}]|$)" || return 1
    if [ -n "$instance_id" ]; then
        printf '%s\n' "$state" | grep -Eq "\"instanceId\":[[:space:]]*\"$instance_id\"" || return 1
    fi
    stamp=$(printf '%s\n' "$state" | sed -n 's/.*"updatedAt":[[:space:]]*\([0-9][0-9]*\).*/\1/p')
    case "$stamp" in ''|*[!0-9]*) return 1 ;; esac
    now=$(date +%s)
    [ "$stamp" -ge "$(((now - 15) * 1000))" ] && [ "$stamp" -lt "$(((now + 2) * 1000))" ]
}
if [ "$action" = status ]; then
    if [ -n "$process_id" ] && fresh_status; then
        printf '%s\n' "$state"
    elif [ -n "$process_id" ]; then
        printf '{"ready":false,"running":true,"pid":%s}\n' "$process_id"
    else
        printf '{"ready":false,"running":false}\n'
    fi
    exit 0
fi
if [ -z "$process_id" ]; then
    if [ -f "$instance" ]; then echo 'Worklog is starting. Try again.' >&2; exit 1; fi
    if [ "$action" = show ]; then exec /bin/sh "$(dirname -- "$0")/run.command"; fi
    exit 0
fi
[ ! -L "$profile/commands" ] || { echo 'Linked commands folder' >&2; exit 1; }
mkdir -p "$profile/commands"
# Some older previews only publish a PID.
identity=''
if [ -n "$instance_id" ]; then identity=",\"instanceId\":\"$instance_id\""; fi
id=$(/usr/bin/uuidgen)
timestamp=$(date +%s)000
printf '{"action":"%s","createdAt":%s,"pid":%s%s}\n' "$action" "$timestamp" "$process_id" "$identity" > "$profile/commands/$id.tmp"
mv "$profile/commands/$id.tmp" "$profile/commands/$id.json"
if [ "$action" = show ]; then
    # Start.command reuses this path for an existing widget. Merely queuing a
    # request does not mean that the event loop is able to receive it.
    count=0
    while [ -f "$profile/commands/$id.json" ] && kill -0 "$process_id" 2>/dev/null && [ "$count" -lt 5 ]; do
        sleep 1
        count=$((count + 1))
    done
    if [ -f "$profile/commands/$id.json" ] || ! kill -0 "$process_id" 2>/dev/null ||
        ! grep -Eq "\"pid\":[[:space:]]*$process_id([,}]|$)" "$instance" 2>/dev/null ||
        { [ -n "$instance_id" ] && ! grep -Eq "\"instanceId\":[[:space:]]*\"$instance_id\"" "$instance" 2>/dev/null; }; then
        rm -f "$profile/commands/$id.json"
        printf '실행 중인 위젯이 열기 요청에 응답하지 않았습니다. Keychain 접근 요청과 %s/startup.log를 확인해 주세요.\n' "$profile" >&2
        exit 1
    fi
elif [ "$action" = stop ]; then
    count=0
    while kill -0 "$process_id" 2>/dev/null && [ "$count" -lt 15 ]; do
        sleep 1
        count=$((count + 1))
    done
    if kill -0 "$process_id" 2>/dev/null || [ -f "$instance" ]; then
        rm -f "$profile/commands/$id.json"
        echo 'Worklog did not stop. Files were preserved.' >&2
        exit 1
    fi
fi
