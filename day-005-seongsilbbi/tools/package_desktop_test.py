"""Package bytes and POSIX installer regression checks; not macOS UI evidence."""
from contextlib import redirect_stdout
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import zipfile


ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('desktop_packager', ROOT / 'tools/package-desktop.py')
packager = importlib.util.module_from_spec(spec)
spec.loader.exec_module(packager)


class DesktopPackageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sandbox = tempfile.TemporaryDirectory(prefix='bbi-package-regression-')
        cls.work = Path(cls.sandbox.name)
        packager.OUT = cls.work / 'packages'
        with redirect_stdout(io.StringIO()):
            packager.main()
        cls.artifacts = json.loads((packager.OUT / 'release-manifest.json').read_text(encoding='utf-8'))['artifacts']

    @classmethod
    def tearDownClass(cls):
        cls.sandbox.cleanup()

    def mac_fixture(self, fake_osa=False, launch_ok=False, openssl=False, simulate_diagnostic_failure=False):
        shell = shutil.which('sh')
        if not shell and os.name == 'nt':
            git_shell = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Git/bin/bash.exe'
            if git_shell.is_file():
                shell = str(git_shell)
        if not shell:
            self.skipTest('POSIX shell unavailable; run Diagnose.command on a Mac')
        if openssl:
            openssl_path = subprocess.run([shell, '-c', 'command -v openssl'], capture_output=True, timeout=10).stdout.strip()
            if not openssl_path.startswith(b'/'):
                self.skipTest('OpenSSL unavailable in the POSIX shell')
        work = Path(tempfile.mkdtemp(dir=self.work)).resolve()
        source = work / "WorklogScripts 성실삐 & 'preview' (1)"
        with zipfile.ZipFile(packager.OUT / f'WorklogScripts-{packager.VERSION}-macos-preview.zip') as z:
            z.extractall(source)
        # Only replace unavailable OS utilities in this disposable, re-hashed copy.
        # No commands in these tests may launch an actual Mac UI or contact a service.
        for script in source.rglob('*.command'):
            data = script.read_bytes()
            if openssl:
                data = data.replace(b'/usr/bin/shasum', b'/no-such-shasum').replace(b'/usr/bin/openssl', b'"$TEST_OPENSSL"')
            elif os.name == 'nt' and (Path(shell).parents[1] / 'usr/bin/core_perl/shasum').is_file():
                data = data.replace(b'/usr/bin/shasum', b'/usr/bin/core_perl/shasum')
            elif os.name == 'nt' or not Path('/usr/bin/shasum').exists():
                data = data.replace(b'/usr/bin/shasum -a 256', b'/usr/bin/sha256sum').replace(b'/usr/bin/shasum', b'/usr/bin/sha256sum')
            if fake_osa:
                data = data.replace(b'/usr/bin/osascript', b'"$TEST_OSA"')
                data = data.replace(b'/usr/bin/uuidgen', b'printf "%s" "$$"')
            if simulate_diagnostic_failure and script.name == 'verify.command':
                # Exercise only the failure reporter, never claim a native success.
                self.assertTrue(fake_osa and not launch_ok)
                data = data.replace(b'uname -s', b'printf Darwin')
            script.write_bytes(data)
        manifest = source / 'payload.sha256'
        paths = [line.split('  ')[1] for line in manifest.read_text('ascii').splitlines()]
        manifest.write_bytes(''.join(hashlib.sha256((source / f).read_bytes()).hexdigest() + '  ' + f + '\n' for f in paths).encode('ascii'))
        base = work / 'install space 한글'
        profile = work / 'profile'
        stub = work / 'mock-osascript'
        if fake_osa:
            stub.write_bytes(br'''#!/bin/sh
case "$3" in
  */Update.js) test -d "$5" && printf '%s\n' "$4" > "$5/update-root" ;;
  */ready.js)
    if [ "$4" = --owner ]; then test -f "$WORKLOG_READY_ROOT/installed.txt"; exit $?; fi
    [ "$WORKLOG_READY_ROOT" = "$WORKLOG_SCRIPTS_ROOT" ] &&
      grep -F "\"pid\":$WORKLOG_READY_PID," "$WORKLOG_SCRIPTS_HOME/status.json" >/dev/null ;;
  */Runtime.js)
    if [ "$TEST_LAUNCH" = timeout ]; then exit 124; fi
    if [ "$TEST_LAUNCH" != yes ]; then echo '[Worklog] panel-failed' >&2; exit 17; fi
    dir="$WORKLOG_SCRIPTS_HOME"
    trap 'rm -f "$dir/instance.json" "$dir/status.json"' EXIT
    printf '{"pid":%s,"instanceId":"fixture-uuid","ready":true,"updatedAt":%s000}\n' "$$" "$(date +%s)" > "$dir/instance.json"
    cp "$dir/instance.json" "$dir/status.json"
    printf '%s\n' "$WORKLOG_SCRIPTS_ROOT" >> "$dir/started"
    count=0
    while [ "$count" -lt 180 ] && [ ! -f "$dir/test-end" ]; do
      for item in "$dir"/commands/*.json; do
        [ -f "$item" ] || continue
        cat "$item" >> "$dir/received"
        if grep -F '"action":"stop"' "$item" >/dev/null; then rm -f "$item"; exit 0; fi
        rm -f "$item"
      done
      count=$((count + 1))
      sleep 0.5
    done
    exit 1 ;;
  *) exit 19 ;;
esac
''')
            stub.chmod(0o755)
        env = {k: v for k, v in os.environ.items() if not k.startswith('WORKLOG_')}
        def posix(path):
            value = path.as_posix()
            return '/' + value[0].lower() + value[2:] if os.name == 'nt' else value

        env.update(HOME=posix(work), WORKLOG_SCRIPTS_INSTALL_BASE=posix(base),
                   WORKLOG_SCRIPTS_HOME=posix(profile), TEST_OSA=posix(stub),
                   TEST_LAUNCH='yes' if launch_ok else 'no')
        if openssl:
            env['TEST_OPENSSL'] = openssl_path.decode('utf-8')
        if simulate_diagnostic_failure:
            env['TMPDIR'] = posix(work)

        def run(script, *args, **overrides):
            # The diagnostic performs two installs plus 13 shell checks. OpenSSL
            # also spawns one process per file on Windows when Perl is absent.
            timeout = 90 if simulate_diagnostic_failure or openssl else 30
            return subprocess.run([shell, (source / script).as_posix(), *args], cwd=work, env={**env, **overrides},
                                  capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout)

        return run, source, base / 'app', profile

    def test_all_archives_have_lf_manifests_and_valid_payload_hashes(self):
        for artifact in self.artifacts:
            archive = packager.OUT / artifact['name']
            self.assertEqual(hashlib.sha256(archive.read_bytes()).hexdigest(), artifact['sha256'])
            with zipfile.ZipFile(archive) as z:
                prefix = 'WorklogScripts/' if '-update' in artifact['name'] else ''
                manifest = z.read(prefix + 'payload.sha256')
                self.assertNotIn(b'\r', manifest, artifact['name'])
                self.assertTrue(manifest.endswith(b'\n'))
                names = []
                for line in manifest.decode('ascii').splitlines():
                    digest, relative = line.split('  ', 1)
                    names.append(relative)
                    self.assertEqual(hashlib.sha256(z.read(prefix + relative)).hexdigest(), digest, relative)
                self.assertEqual(len(names), len(set(names)))
                self.assertEqual(set(z.namelist()), {prefix + n for n in names + ['payload.sha256']})
                for entry in z.infolist():
                    if entry.filename == prefix + 'LICENSE' or entry.filename.endswith(('.json', '.md', '.txt', '.xaml')):
                        self.assertNotIn(b'\r\n', z.read(entry), entry.filename)
                    if entry.filename.endswith('.command'):
                        self.assertNotIn(b'\r', z.read(entry))
                        self.assertTrue(z.read(entry).startswith(b'#!/bin/sh\n'))
                        self.assertEqual(entry.create_system, 3)
                        self.assertEqual((entry.external_attr >> 16) & 0o777, 0o755)
                if artifact['platform'] == 'macos':
                    self.assertEqual({n for n in names if '/' not in n and n.endswith('.command')},
                                     {n + '.command' for n in ('Install','Start','Stop','Show','Refresh','Status','Update','Uninstall','Diagnose')})
                    for name in ('Runtime.js', 'Core.js', 'Widget.js', 'Update.js', 'StartupConsent.js',
                                 'Settings.js', 'ready.js', 'startup.js', 'install.command', 'run.command',
                                 'verify.command', 'control.command'):
                        self.assertIn('desktop/macos/' + name, names)
                    self.assertIn('desktop/updates.js', names)
                    self.assertFalse(any(n.startswith('desktop/windows/') for n in names))
        self.assertNotIn(b'\r', (packager.OUT / 'SHA256SUMS.txt').read_bytes())

    def test_posix_install_copy_update_and_reject_unsafe_packages(self):
        invoke, source, installed, profile = self.mac_fixture()
        def run(*args):
            return invoke('desktop/macos/install.command', *args, '--isolated')
        result = run()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue((installed / 'installed.txt').is_file())
        original = (source / 'payload.sha256').read_bytes()
        (source / 'payload.sha256').write_bytes(original.replace(b'\n', b'\r\n'))
        result = run('--update')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((installed / 'payload.sha256').read_bytes(), original.replace(b'\n', b'\r\n'))
        self.assertEqual((installed / 'desktop/macos/Runtime.js').read_bytes(), (source / 'desktop/macos/Runtime.js').read_bytes())
        before = (installed / 'desktop/macos/Runtime.js').read_bytes()
        runtime = source / 'desktop/macos/Runtime.js'
        runtime.write_bytes(before + b'\n// corrupt fixture\n')
        result = run('--update')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Checksum mismatch', result.stderr)
        self.assertEqual((installed / 'desktop/macos/Runtime.js').read_bytes(), before)
        runtime.write_bytes(before)
        for invalid in ['../outside', '/outside', 'desktop/windows/Runtime.ps1', 'desktop/macos/bad name.js',
                        'desktop/./macos/Core.js', 'desktop//macos/Core.js', 'installed.txt']:
            (source / 'payload.sha256').write_bytes(original + ('a' * 64 + '  ' + invalid + '\r\n').encode('ascii'))
            result = run('--update')
            self.assertNotEqual(result.returncode, 0, invalid)
            self.assertIn('Unsafe payload', result.stderr)
            self.assertEqual((installed / 'desktop/macos/Runtime.js').read_bytes(), before)
        manifest = source / 'payload.sha256'
        for missing in [b'desktop/macos/startup.js', b'desktop/macos/Update.js', b'Update.command', b'desktop/updates.js']:
            manifest.write_bytes(b''.join(line for line in original.splitlines(True) if not line.endswith(b'  '+missing+b'\n')))
            result = run('--update')
            self.assertNotEqual(result.returncode, 0, missing)
            self.assertIn('Incomplete payload', result.stderr)
            self.assertTrue((installed / missing.decode('ascii')).is_file())
        (source / 'desktop/macos/Core.js.bak').write_bytes((source / 'desktop/macos/Core.js').read_bytes())
        manifest.write_bytes(original.replace(b'  desktop/macos/Core.js\n', b'  desktop/macos/Core.js.bak\n'))
        self.assertNotEqual(run('--update').returncode, 0)
        manifest.write_bytes(original + original.splitlines(True)[0])
        self.assertNotEqual(run('--update').returncode, 0)
        manifest.write_bytes(original.rstrip(b'\n'))
        result = run('--update')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((installed / 'release.json').is_file())
        result = run('--uninstall')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertFalse(installed.exists())

    def test_openssl_fallback_checks_the_staged_bytes_when_shasum_is_absent(self):
        run, source, installed, _ = self.mac_fixture(openssl=True)
        result = run('desktop/macos/install.command', '--isolated')
        self.assertEqual(result.returncode, 0, result.stderr)
        original = (installed / 'Diagnose.command').read_bytes()
        (source / 'Diagnose.command').write_bytes(original + b'# changed\n')
        result = run('desktop/macos/install.command', '--update', '--isolated')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Checksum mismatch: Diagnose.command', result.stderr)
        self.assertEqual((installed / 'Diagnose.command').read_bytes(), original)

    def test_start_reports_a_detached_process_that_exited_immediately(self):
        run, _, _, profile = self.mac_fixture(fake_osa=True)
        result = run('Start.command')
        self.assertEqual(result.returncode, 17, result.stderr)
        self.assertIn('startup.log', result.stderr)
        self.assertIn('panel-failed', result.stderr)
        self.assertIn('panel-failed', (profile / 'startup.log').read_text('utf-8'))

    def test_diagnose_reports_failed_stage_even_if_the_terminal_closes(self):
        run, _, _, profile = self.mac_fixture(fake_osa=True, simulate_diagnostic_failure=True)
        result = run('Diagnose.command')
        self.assertEqual(result.returncode, 17, result.stderr)
        report = profile.parent / 'Library/Logs/DailyOddBuilds/WorklogScripts/last-diagnosis.json'
        self.assertTrue(report.is_file(), result.stderr)
        summary = json.loads(report.read_text('utf-8'))
        self.assertIs(summary['passed'], False)
        self.assertEqual(summary['phase'], 'native')
        self.assertEqual(summary['exitCode'], 17)
        self.assertIn('panel-failed', summary['detail'])
        self.assertNotIn(str(profile.parent.name), report.read_text('utf-8'))
        self.assertFalse(profile.exists())

    def test_update_prepares_private_profile_even_before_first_start(self):
        run, source, _, profile = self.mac_fixture(fake_osa=True)
        result = run('Update.command')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(source.name, (profile / 'update-root').read_text('utf-8'))

    def test_install_wrapper_restores_existing_installation_on_failed_launch(self):
        run, _, installed, profile = self.mac_fixture(fake_osa=True)
        result = run('desktop/macos/install.command', '--isolated')
        self.assertEqual(result.returncode, 0, result.stderr)
        (installed / 'sentinel').write_text('previous')
        profile.mkdir(exist_ok=True)
        (profile / 'widget.json').write_text('{"theme":"dark"}')
        result = run('Install.command', '--isolated')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('startup.log', result.stderr)
        self.assertEqual((installed / 'sentinel').read_text(), 'previous')
        self.assertEqual((profile / 'widget.json').read_text(), '{"theme":"dark"}')
        self.assertFalse((installed.parent / 'install-lock').exists())
        result = run('Update.command')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue((profile / 'update-root').read_text('utf-8').strip().endswith('/app'))

    def test_slow_start_keeps_the_previous_tree_and_never_swaps_under_a_live_process(self):
        run, _, installed, profile = self.mac_fixture(fake_osa=True)
        result = run('desktop/macos/install.command', '--isolated')
        self.assertEqual(result.returncode, 0, result.stderr)
        (installed / 'sentinel').write_text('previous')
        result = run('Install.command', '--isolated', TEST_LAUNCH='timeout')
        self.assertEqual(result.returncode, 124, result.stderr)
        self.assertIn('.install.', result.stderr)
        previous = list(installed.parent.glob('.install.*/previous/sentinel'))
        self.assertEqual(len(previous), 1)
        self.assertEqual(previous[0].read_text(), 'previous')
        self.assertTrue((installed / 'installed.txt').exists())
        self.assertFalse((installed / 'sentinel').exists())
        self.assertFalse((installed.parent / 'install-lock').exists())

    def test_start_rejects_non_file_logs_and_relative_or_overlapping_profiles(self):
        run, _, installed, profile = self.mac_fixture(fake_osa=True)
        profile.mkdir()
        (profile / 'startup.log').write_text('preserve')
        (profile / 'startup.previous.log').mkdir()
        result = run('Start.command')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual((profile / 'startup.log').read_text(), 'preserve')
        for script in ['Start.command', 'Update.command', 'Status.command', 'Install.command']:
            result = run(script, WORKLOG_SCRIPTS_HOME='relative')
            self.assertNotEqual(result.returncode, 0, script)
            self.assertFalse((profile.parent / 'relative').exists())
        result = run('desktop/macos/install.command', '--isolated')
        self.assertEqual(result.returncode, 0, result.stderr)
        # Use the installer receipt's native POSIX path on both Mac and Git Bash.
        target = (installed / 'installed.txt').read_text('utf-8').splitlines()[1]
        for suffix in ['/settings', '/../app/settings', '//settings', '']:
            result = run('Uninstall.command', '--isolated', WORKLOG_SCRIPTS_HOME=target + suffix)
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(installed.is_dir())

    def test_installation_does_not_replace_a_widget_starting_before_its_first_record(self):
        run, _, installed, profile = self.mac_fixture(fake_osa=True)
        result = run('desktop/macos/install.command', '--isolated')
        self.assertEqual(result.returncode, 0, result.stderr)
        (installed / 'sentinel').write_text('previous')
        (profile / 'instance.lock').mkdir(parents=True)
        result = run('Uninstall.command', '--isolated')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual((installed / 'sentinel').read_text(), 'previous')

    def test_orphan_status_is_not_reported_as_running(self):
        run, _, _, profile = self.mac_fixture()
        profile.mkdir()
        (profile / 'status.json').write_text('{"ready":true,"pid":2}')
        result = run('Status.command')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), {'ready':False, 'running':False})

    def test_live_pid_with_a_stale_heartbeat_does_not_make_start_succeed(self):
        run, source, _, profile = self.mac_fixture(fake_osa=True)
        profile.mkdir()
        # The parent shell stays alive but never reads the widget's command queue.
        (source / 'stalled.sh').write_bytes(br'''#!/bin/sh
set -eu
root=$(dirname "$0")
printf '{"pid":%s,"ready":true,"updatedAt":1}\n' "$$" > "$WORKLOG_SCRIPTS_HOME/instance.json"
cp "$WORKLOG_SCRIPTS_HOME/instance.json" "$WORKLOG_SCRIPTS_HOME/status.json"
/bin/sh "$root/Status.command"
/bin/sh "$root/Start.command"
exit 0
''')
        result = run('stalled.sh')
        self.assertIs(json.loads(result.stdout)['ready'], False)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('startup.log', result.stderr)
        self.assertFalse(list((profile / 'commands').glob('*.json')))

    def test_refuses_foreign_directories_and_concurrent_installers(self):
        run, _, installed, _ = self.mac_fixture(fake_osa=True)
        installed.mkdir(parents=True)
        marker = installed / 'sentinel'
        marker.write_text('unrelated')
        for command in ['Install.command', 'Uninstall.command']:
            result = run(command, '--isolated')
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('not owned', result.stderr)
            self.assertEqual(marker.read_text(), 'unrelated')
        lock = installed.parent / 'install-lock'
        lock.mkdir()
        result = run('Install.command', '--isolated')
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue(lock.is_dir())
        self.assertEqual(marker.read_text(), 'unrelated')

    def test_shell_lifecycle_with_a_detached_fixture_instead_of_appkit(self):
        run, _, installed, profile = self.mac_fixture(fake_osa=True, launch_ok=True)

        def success(*args):
            result = run(*args)
            log = profile / 'startup.log'
            self.assertEqual(result.returncode, 0, repr(args) + result.stderr +
                             (log.read_text('utf-8') if log.is_file() else ''))
            return result.stdout

        try:
            success('Install.command', '--isolated')
            status = json.loads(success('Status.command'))
            self.assertIs(status['ready'], True)
            pid = status['pid']
            success('Start.command')
            success('Refresh.command')
            self.assertEqual(json.loads(success('Status.command'))['pid'], pid)
            success('desktop/macos/install.command', '--update', '--isolated')
            self.assertNotEqual(json.loads(success('Status.command'))['pid'], pid)
            self.assertEqual((installed / 'installed.txt').read_text('utf-8').splitlines()[2], 'isolated')
            success('Stop.command')
            self.assertFalse(json.loads(success('Status.command'))['running'])
            success('Show.command')
            success('Uninstall.command', '--isolated')
            self.assertFalse(installed.exists())
            starts = (profile / 'started').read_text('utf-8').splitlines()
            self.assertEqual(len(starts), 3)
            self.assertTrue(all(p.endswith('/app') for p in starts))
            messages = [json.loads(line) for line in (profile / 'received').read_text('utf-8').splitlines()]
            self.assertTrue(all(m.get('instanceId') == 'fixture-uuid' for m in messages))
            self.assertEqual({m['action'] for m in messages}, {'show','refresh','stop'})
            self.assertTrue(all(m['pid'] == pid for m in messages if m['action'] != 'stop'))
        finally:
            if profile.exists():
                (profile / 'test-end').touch()


if __name__ == '__main__':
    unittest.main(verbosity=2)
