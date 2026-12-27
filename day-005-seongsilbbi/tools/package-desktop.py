"""Build runtime-free desktop ZIPs. Python is a developer tool only."""
from pathlib import Path
import hashlib, json, zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist-scripts'
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']

MAC_COMMANDS = {
    'Install': ('install.command', '--launch'),
    'Start': ('run.command', ''),
    'Stop': ('control.command', 'stop'),
    'Show': ('control.command', 'show'),
    'Refresh': ('control.command', 'refresh'),
    'Status': ('control.command', 'status'),
    'Update': ('Update.js', '--force'),
    'Uninstall': ('install.command', '--uninstall'),
    'Diagnose': ('verify.command', ''),
}
# Finder and editors may leave .DS_Store, AppleDouble and backup files behind.
# Package only the files needed in this preview, and fail for any missing input.
MAC_SOURCES = (
    'Runtime.js', 'Core.js', 'Widget.js', 'Settings.js', 'StartupConsent.js',
    'Update.js', 'ready.js', 'startup.js', 'control.command', 'run.command',
    'install.command', 'verify.command',
)
MAC_ASSETS = (
    'Nunito-Bold.ttf', 'Nunito-ExtraBold.ttf', 'NanumSquareRoundR.ttf',
    'NanumSquareRoundB.ttf', 'NanumSquareRoundEB.ttf', 'robot.png',
    'LICENSE-Fluent-Emoji.txt', 'OFL-Nunito.txt', 'OFL-NanumSquareRound.txt',
    'README.md', 'app.ico',
)


def mac_wrapper(name):
    script, args = MAC_COMMANDS[name]
    body = '''#!/bin/sh
set -eu
umask 077
PATH="/usr/bin:/bin:/usr/sbin:/sbin${PATH:+:$PATH}"
export PATH
root=$(CDPATH="" cd -- "$(dirname -- "$0")" && pwd -P)
'''
    if name in ('Start', 'Show', 'Update'):
        body += '''base=${WORKLOG_SCRIPTS_INSTALL_BASE:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
case "$base" in /*) ;; *) echo 'Use an absolute installation path.' >&2; exit 1 ;; esac
if [ -f "$base/app/installed.txt" ] && [ ! -L "$base/app" ] && [ ! -L "$base/app/installed.txt" ]; then
    installed=$(CDPATH="" cd -- "$base/app" && pwd -P)
    if [ "$(head -n 1 "$installed/installed.txt")" = WorklogScripts ] && [ "$(sed -n '2p' "$installed/installed.txt")" = "$installed" ]; then
        root=$installed
    fi
fi
'''
    body += f'''if [ ! -f "$root/desktop/macos/{script}" ]; then
    echo '성실삐 실행 파일을 찾지 못했습니다. ZIP 전체를 새 폴더에 풀어 주세요.' >&2
    exit 1
fi
'''
    if name == 'Update':
        body += '''profile=${WORKLOG_SCRIPTS_HOME:-"$HOME/Library/Application Support/DailyOddBuilds/WorklogScripts"}
while [ "$profile" != / ] && [ "${profile%/}" != "$profile" ]; do profile=${profile%/}; done
case "$profile/" in
    *'/../'*|*'/./'*|*'//'*) echo 'Use a normalized profile path.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Use an absolute profile path.' >&2; exit 1 ;;
esac
mkdir -p "$profile"
exec /usr/bin/osascript -l JavaScript "$root/desktop/macos/Update.js" "$root" "$profile" --force "$@"
'''
    else:
        if name == 'Start':
            body += '''if [ ! -f "$root/desktop/macos/control.command" ]; then
    echo '성실삐 실행 파일을 찾지 못했습니다. ZIP 전체를 새 폴더에 풀어 주세요.' >&2
    exit 1
fi
if [ "$#" -eq 0 ]; then exec /bin/sh "$root/desktop/macos/control.command" show; fi
'''
        body += f'exec /bin/sh "$root/desktop/macos/{script}" {args} "$@"\n'
    return body.encode('utf-8')


def main():
    OUT.mkdir(exist_ok=True)
    artifacts = []
    for platform in ('windows', 'macos'):
        folder = OUT / f'WorklogScripts-{VERSION}-{platform}'
        folder.mkdir(exist_ok=True)
        files = [ROOT / 'LICENSE', ROOT / 'config/firebase.json', ROOT / 'desktop/README.md', ROOT / 'desktop/themes.json', ROOT / 'desktop/updates.js']
        if platform == 'macos':
            files += [ROOT / 'desktop/assets' / name for name in MAC_ASSETS]
            files += [ROOT / 'desktop/macos' / name for name in MAC_SOURCES]
            for source in files:
                if not source.is_file() or source.is_symlink() or any(
                    parent.is_symlink() for parent in source.parents if parent.is_relative_to(ROOT)
                ):
                    raise ValueError(f'Missing or linked Mac package input: {source.relative_to(ROOT)}')
        else:
            files += sorted((ROOT / 'desktop/assets').glob('*')) + sorted((ROOT / 'desktop/windows').glob('*'))
        manifest = []
        for source in files:
            if not source.is_file(): continue
            rel = source.relative_to(ROOT).as_posix()
            data = source.read_bytes()
            if source.suffix == '.ps1': data = source.read_text(encoding='utf-8-sig').replace('\r\n','\n').encode('utf-8-sig')
            elif source.suffix in ('.command','.js','.cs'): data = source.read_text(encoding='utf-8-sig').replace('\r\n','\n').encode('utf-8')
            elif source.name == 'LICENSE' or source.suffix in ('.json', '.md', '.txt', '.xaml'):
                # Git for Windows may check out these manifest inputs with CRLF.
                data = data.replace(b'\r\n', b'\n')
            if source.suffix == '.command' and (not data.startswith(b'#!/bin/sh\n') or b'\x00' in data):
                raise ValueError(f'Invalid shell launcher: {rel}')
            target=folder/rel; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(data); manifest.append(rel)
        commands = {'Install':('Install.ps1','-Launch'),'Start':('Launch.ps1',''),'Stop':('Control.ps1','-Action stop'),'Show':('Control.ps1','-Action show'),'Refresh':('Control.ps1','-Action refresh'),'Status':('Control.ps1','-Action status'),'Update':('Update.ps1','-Force'),'Uninstall':('Install.ps1','-Action Uninstall'),'Diagnose':('Verify.ps1','')}
        for name,(script,args) in (commands if platform == 'windows' else MAC_COMMANDS).items():
            if platform == 'windows':
                rel=name+'.cmd';data=('@echo off\r\npowershell.exe -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0desktop\\windows\\'+script+'" '+args+' %*\r\nexit /b %errorlevel%\r\n').encode('ascii')
            else:
                rel = name + '.command'
                data = mac_wrapper(name)
            (folder/rel).write_bytes(data);manifest.append(rel)
        if platform == 'macos':
            for rel in manifest:
                if rel.endswith('.command'):
                    (folder / rel).chmod(0o755)
        # PowerShell 5.1 also reads this file with the system code page in older installers.
        (folder/'release.json').write_bytes((json.dumps({'product':'WorklogScripts','displayName':'성실삐🤖','day':'005','version':VERSION,'platform':platform,'runtime':'os-built-in','macDeviceVerified':False,'repository':'hssum9409/daily_odd_builds-public','tag':'day005-v'+VERSION},ensure_ascii=True,indent=2)+'\n').encode('utf-8'));manifest.append('release.json')
        # Text-mode writes on Windows silently turn LF into CRLF. Manifest bytes
        # must be portable: POSIX read otherwise includes CR in the file name.
        (folder/'payload.sha256').write_bytes(''.join(hashlib.sha256((folder/rel).read_bytes()).hexdigest()+'  '+rel+'\n' for rel in sorted(manifest)).encode('ascii'))
        archive=OUT/(folder.name+('.zip' if platform=='windows' else '-preview.zip'))
        update=OUT/('WorklogScripts-'+platform+'-update'+('-preview' if platform=='macos' else '')+'.zip')
        for destination,prefix in ((archive,''),(update,'WorklogScripts/')):
            with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as z:
                for rel in sorted(manifest+['payload.sha256']):
                    source=folder/rel;info=zipfile.ZipInfo(prefix+rel);info.create_system=3;info.external_attr=(0o100755 if source.suffix=='.command' else 0o100644)<<16;info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,source.read_bytes())
            item={'platform':platform,'name':destination.name,'bytes':destination.stat().st_size,'sha256':hashlib.sha256(destination.read_bytes()).hexdigest()};artifacts.append(item);print(json.dumps(item))
    (OUT/'SHA256SUMS.txt').write_bytes(''.join(item['sha256']+'  '+item['name']+'\n' for item in artifacts).encode('ascii'))
    (OUT/'release-manifest.json').write_bytes((json.dumps({'product':'성실삐','day':'005','version':VERSION,'tag':'day005-v'+VERSION,'macDeviceVerified':False,'artifacts':artifacts},ensure_ascii=False,indent=2)+'\n').encode('utf-8'))

if __name__=='__main__':main()
