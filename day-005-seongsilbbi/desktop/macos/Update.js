/* Separate JXA process. Verify the complete candidate before stopping the widget. */
ObjC.import('Foundation');
ObjC.import('AppKit');

function installOptions(receipt, root) {
    var lines = receipt.split(/\r?\n/);
    if (lines[0] !== 'WorklogScripts' || lines[1] !== root || !/\/app$/.test(root) ||
        (lines[2] && lines[2] !== 'standard' && lines[2] !== 'isolated')) throw new Error('update_install');
    return lines[2] === 'isolated' ? ['--update', '--isolated'] : ['--update'];
}

function validateArchive(entries, listing) {
    var seen = Object.create(null), size = 0, count = 0;
    if (!entries.length || entries.length > 256) throw new Error('update_checksum');
    entries.forEach(function (name) {
        // APFS is commonly case insensitive. Never let two names overwrite one another.
        var key = name.toLowerCase();
        if (!/^WorklogScripts\/[a-zA-Z0-9_./-]+$/.test(name) || /\/(?:\.{1,2})?(?:\/|$)/.test(name) || seen[key]) throw new Error('update_checksum');
        seen[key] = true;
    });
    listing.split(/\r?\n/).forEach(function (line) {
        if (!/^[a-z-][rwxstST-]{9}\s/.test(line)) return;
        var parts = line.split(/\s+/);
        if (!/^-[rwx-]{9}$/.test(parts[0]) || !/^\d+$/.test(parts[3]) ||
            parts[parts.length - 1] !== entries[count]) throw new Error('update_checksum');
        count++;
        size += Number(parts[3]);
    });
    if (count !== entries.length || size > 67108864) throw new Error('update_checksum');
}

function payloadFiles(manifest, entries) {
    var records = [], seen = Object.create(null);
    manifest.replace(/\r?\n$/, '').split(/\r?\n/).forEach(function (line) {
        var match = /^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/.exec(line);
        if (!match) throw new Error('update_checksum');
        var name = match[2], key = name.toLowerCase();
        if (/(^|\/)(?:\.{1,2})?(?:\/|$)/.test(name) ||
            !/^(?:[A-Za-z]+\.command|LICENSE|release\.json|config\/firebase\.json|desktop\/(?:README\.md|themes\.json|updates\.js|(?:macos|assets)\/[A-Za-z0-9_.-]+))$/.test(name) ||
            seen[key]) throw new Error('update_checksum');
        if (entries && entries.indexOf('WorklogScripts/' + name) < 0) throw new Error('update_checksum');
        records.push({name:name, hash:match[1]});
        seen[key] = name;
    });
    if (entries && (entries.length !== records.length + 1 || entries.indexOf('WorklogScripts/payload.sha256') < 0)) throw new Error('update_checksum');
    var required = ['config/firebase.json', 'desktop/themes.json', 'desktop/updates.js', 'release.json'];
    'Install Start Stop Show Refresh Status Update Uninstall Diagnose'.split(' ').forEach(function (name) { required.push(name + '.command'); });
    'Runtime.js Core.js Widget.js Settings.js StartupConsent.js Update.js ready.js startup.js run.command control.command install.command verify.command'.split(' ').forEach(function (name) { required.push('desktop/macos/' + name); });
    'Nunito-Bold.ttf Nunito-ExtraBold.ttf NanumSquareRoundR.ttf NanumSquareRoundB.ttf NanumSquareRoundEB.ttf robot.png LICENSE-Fluent-Emoji.txt OFL-Nunito.txt OFL-NanumSquareRound.txt'.split(' ').forEach(function (name) { required.push('desktop/assets/' + name); });
    required.forEach(function (name) { if (seen[name.toLowerCase()] !== name) throw new Error('update_checksum'); });
    return records;
}

function matchesDigest(line, record) {
    // shasum marks text with a space and binary data with an asterisk.
    return line === record.hash + '  ' + record.name || line === record.hash + ' *' + record.name;
}

function hasScript(command, path) {
    var index = command.indexOf(path);
    return index >= 0 && (index === 0 || /\s/.test(command[index-1])) && /^(?:\s|$)/.test(command.slice(index+path.length));
}

function advanced(first, next, root, version, started, now) {
    function valid(record) {
        return record && record.product === 'WorklogScripts' && record.ready === true &&
            record.root === root && record.version === version && Number.isInteger(record.pid) && record.pid > 1 &&
            record.instanceId && Number.isInteger(record.ticks) && Number.isFinite(record.updatedAt) &&
            record.updatedAt >= started && record.updatedAt <= now && now - record.updatedAt <= 3000;
    }
    return !!(valid(first) && valid(next) && first.pid === next.pid && first.instanceId === next.instanceId &&
        next.ticks > first.ticks && next.updatedAt > first.updatedAt);
}

function run(argv) {
    var root = argv[0], home = argv[1], force = argv.indexOf('--force') >= 0, fm = $.NSFileManager.defaultManager;
    if (!root || !home || root[0] !== '/' || home[0] !== '/') throw new Error('update_install');
    function missing(v) { return v == null || (typeof v.isNil === 'function' && v.isNil()); }
    function read(p) {
        var data = $.NSString.stringWithContentsOfFileEncodingError($(p), $.NSUTF8StringEncoding, $());
        return missing(data) ? '' : (ObjC.unwrap(data) || '').replace(/^\uFEFF/, '');
    }
    function json(p) { try { return JSON.parse(read(p)); } catch (_) { return null; } }
    function write(p, v) {
        if (!$(JSON.stringify(v, null, 2)).writeToFileAtomicallyEncodingError($(p), true, $.NSUTF8StringEncoding, $())) throw new Error('update_install');
    }
    function mkdir(p) {
        if (!fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError($(p), true, $(), $())) throw new Error('update_install');
    }
    function exec(path, args, failure, options) {
        options = options || {};
        var p = $.NSTask.alloc.init, out = $.NSPipe.pipe, environment = $.NSProcessInfo.processInfo.environment.mutableCopy;
        environment.setObjectForKey($(home), $('WORKLOG_SCRIPTS_HOME'));
        if (options.base) environment.setObjectForKey($(options.base), $('WORKLOG_SCRIPTS_INSTALL_BASE'));
        // Keep filenames and zipinfo columns stable without parsing localized diagnostics.
        if (path === '/usr/bin/unzip') environment.setObjectForKey($('C'), $('LC_ALL'));
        p.currentDirectoryPath = $(options.cwd || '/tmp');
        p.environment = environment; p.launchPath = $(path); p.arguments = $(args);
        p.standardInput = $.NSFileHandle.fileHandleForReadingAtPath($('/dev/null'));
        p.standardOutput = out;
        p.standardError = $.NSFileHandle.fileHandleForWritingAtPath($('/dev/null'));
        try { p.launch; } catch (_) { throw new Error(failure); }
        var bytes = out.fileHandleForReading.readDataToEndOfFile;
        p.waitUntilExit;
        var code = Number(p.terminationStatus);
        if (path === '/bin/ps' && code === 1 && Number(bytes.length) === 0) return '';
        if (code !== 0) {
            var error = new Error(failure);
            error.exitCode = code;
            throw error;
        }
        return ObjC.unwrap($.NSString.alloc.initWithDataEncoding(bytes, $.NSUTF8StringEncoding)) || '';
    }
    function safe(path) {
        if (!path || path[0] !== '/' || /\/\.{1,2}(?:\/|$)/.test(path)) throw new Error('update_install');
        for (var p = path; p && p !== '/'; p = p.slice(0, p.lastIndexOf('/'))) {
            var attr = fm.attributesOfItemAtPathError($(p), $());
            if (!missing(attr) && ObjC.unwrap(attr.objectForKey($.NSFileType)) === 'NSFileTypeSymbolicLink') throw new Error('update_install');
        }
        return path;
    }
    function sizeOf(path) {
        var attr = fm.attributesOfItemAtPathError($(path), $());
        if (missing(attr)) throw new Error('update_download');
        var size = Number(ObjC.unwrap(attr.objectForKey($.NSFileSize)));
        if (!Number.isSafeInteger(size) || size < 0) throw new Error('update_download');
        return size;
    }
    function digest(path) {
        if (fm.isExecutableFileAtPath($('/usr/bin/shasum'))) return exec('/usr/bin/shasum', ['-a','256',path], 'update_checksum').split(/\s/)[0];
        return exec('/usr/bin/openssl', ['dgst','-sha256',path], 'update_checksum').trim().split(/\s+/).pop();
    }
    function payload(path, entries) {
        var records = payloadFiles(read(safe(path + '/payload.sha256')), entries);
        var names = records.map(function (record) { safe(path + '/' + record.name); return record.name; });
        if (fm.isExecutableFileAtPath($('/usr/bin/shasum'))) {
            // The manifest permits only relative ASCII names. Hash them in one Perl process.
            var hashes = exec('/usr/bin/shasum', ['-a','256'].concat(names), 'update_checksum', {cwd:path}).split(/\r?\n/);
            records.forEach(function (r, i) {
                if (!matchesDigest(hashes[i], r)) throw new Error('update_checksum');
            });
        } else {
            records.forEach(function (r) { if (digest(path + '/' + r.name) !== r.hash) throw new Error('update_checksum'); });
        }
        return names;
    }
    function copy(from, to, names) {
        names.concat(['payload.sha256']).forEach(function (name) {
            var dest = safe(to + '/' + name), temp = safe(dest + '.new-' + jobId), slash = name.lastIndexOf('/');
            mkdir(slash < 0 ? to : to + '/' + name.slice(0, slash));
            var existing = fm.attributesOfItemAtPathError($(dest), $());
            if ((!missing(existing) && ObjC.unwrap(existing.objectForKey($.NSFileType)) !== 'NSFileTypeRegular') ||
                fm.fileExistsAtPath($(temp))) throw new Error('update_install');
            // A partial copy must never truncate a runnable portable command.
            try {
                exec('/bin/cp', ['-f', safe(from + '/' + name), temp], 'update_install');
                if (/\.command$/.test(name)) exec('/bin/chmod', ['u+x', temp], 'update_install');
                exec('/bin/mv', ['-f', temp, dest], 'update_install');
            } finally {
                if (fm.fileExistsAtPath($(temp))) fm.removeItemAtPathError($(temp), $());
            }
        });
    }

    mkdir(safe(home));
    var updates = eval(read(root + '/desktop/updates.js') + '\nWorklogUpdates;');
    var release = json(root + '/release.json'), cache = json(home + '/updates.json') || {}, now = Date.now() / 1000;
    if (!release || release.product !== 'WorklogScripts' || release.platform !== 'macos' || !updates.version(release.version)) throw new Error('update_response');
    var current = release.version;
    if (cache.blockedUntil > now && cache.blockedUntil <= now + 86400) return 'rate limited';
    if (!force && cache.nextCheck > now && cache.nextCheck <= now + 86400) return 'cached';
    var lock = $.NSDistributedLock.lockWithPath($(home + '/update.lock'));
    if (missing(lock)) throw new Error('update_install');
    if (!lock.tryLock) {
        var date = lock.lockDate, age = missing(date) ? 0 : -Number(date.timeIntervalSinceNow);
        if (!(age >= 600)) return 'busy';
        var owner = json(home + '/update-owner.json');
        if (owner && Number.isInteger(owner.pid) && owner.pid > 0) {
            try {
                var line = exec('/bin/ps', ['-ww','-p',String(owner.pid),'-o','command='], 'update_install');
                if (hasScript(line, owner.root + '/desktop/macos/Update.js')) return 'busy';
            } catch (_) { return 'busy'; }
        }
        var latestLock = lock.lockDate;
        if (missing(latestLock) || !(-Number(latestLock.timeIntervalSinceNow) >= 600)) return 'busy';
        lock.breakLock;
        if (!lock.tryLock) return 'busy';
    }
    var jobId = ObjC.unwrap($.NSUUID.UUID.UUIDString), job = home + '/updates/' + jobId, backup = job + '/backup';
    var files = [], oldFiles = [], swapped = false, candidate = null, options = null;
    cache.nextCheck = now + 21600;
    function status(s) { cache.status = s; write(home + '/updates.json', cache); }
    function fetch(url, path, max) {
        if (!/^https:\/\/(api\.github\.com|github\.com)\//.test(url)) throw new Error('update_download');
        var headers = path + '.headers', result, text;
        try {
            result = exec('/usr/bin/curl', ['--disable','--silent','--show-error','--location','--proto','=https','--proto-redir','=https',
                '--connect-timeout','10','--max-time','30','--max-filesize',String(max),'-A','WorklogScripts-Updater','-D',headers,
                '-o',path,'--write-out','%{url_effective}\n%{http_code}',url], 'update_download').split('\n');
            text = read(headers);
        } finally {
            fm.removeItemAtPathError($(headers), $());
        }
        var final = result[0], code = Number(result[1]), size = sizeOf(path);
        if (!/^https:\/\/(api\.github\.com|github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//.test(final) ||
            !isFinite(size) || size > max) throw new Error('update_download');
        if (code === 403 || code === 429) {
            var matches = text.match(/^retry-after:\s*(.+)$/gim) || [], retry = matches.length ? matches[matches.length - 1].replace(/^retry-after:\s*/i, '').trim() : '';
            var seconds = /^\d+$/.test(retry) ? Number(retry) : Math.max(0, (Date.parse(retry) - Date.now()) / 1000);
            cache.blockedUntil = now + Math.min(86400, Math.max(21600, isFinite(seconds) ? seconds : 21600));
            cache.nextCheck = cache.blockedUntil;
            throw new Error('update_rate_limit');
        }
        if (code !== 200) throw new Error('update_network');
        return text;
    }
    function latest() {
        var best = null, path = job + '/releases.json';
        try {
            for (var page = 1; page <= 10; page++) {
                // Only use the presence of rel=next. Never follow arbitrary URLs from headers.
                var headers = fetch(updates.api + '&page=' + page, path, 4194304);
                var item = updates.select(json(path), best ? best.version : current, 'macos');
                if (item) best = item;
                if (!/^link:.*rel="next"/im.test(headers)) return best;
            }
            throw new Error('update_response');
        } finally { fm.removeItemAtPathError($(path), $()); }
    }
    function stop() {
        // control.command discards dead PIDs before we test ownership. ps must
        // not turn an already-exited process into a permanent update failure.
        var control = root + '/desktop/macos/control.command';
        exec('/bin/sh', [control, 'status'], 'update_shutdown');
        var record = json(home + '/instance.json');
        if (!record) {
            if (fm.fileExistsAtPath($(home + '/instance.json')) || fm.fileExistsAtPath($(home + '/instance.lock'))) throw new Error('update_shutdown');
            return;
        }
        if (record.root !== root || !Number.isInteger(record.pid) || record.pid <= 0) throw new Error('update_shutdown');
        var line = exec('/bin/ps', ['-ww','-p',String(record.pid),'-o','command='], 'update_shutdown');
        if (!hasScript(line, root + '/desktop/macos/Runtime.js')) throw new Error('update_shutdown');
        exec('/bin/sh', [control, 'stop'], 'update_shutdown');
        if (fm.fileExistsAtPath($(home + '/instance.json')) || fm.fileExistsAtPath($(home + '/instance.lock'))) throw new Error('update_shutdown');
    }
    function start(expected) {
        var started = Date.now(), first = null, timeout = null;
        try { exec('/bin/sh', [root + '/desktop/macos/run.command'], 'update_startup'); }
        catch (error) {
            if (error.exitCode !== 124) throw error;
            timeout = error;
        }
        // A slow Keychain prompt can outlast the shell launcher. Confirm the
        // same launch is advancing before reporting success, including rollback.
        var end = Date.now() + 30000;
        while (Date.now() < end) {
            var record = json(home + '/instance.json');
            if (advanced(first, record, root, expected, started, Date.now())) {
                var line = exec('/bin/ps', ['-ww','-p',String(record.pid),'-o','command='], 'update_startup');
                if (!hasScript(line, root + '/desktop/macos/Runtime.js')) throw new Error('update_startup');
                return;
            }
            if (record) first = record;
            $.NSThread.sleepForTimeInterval(0.25);
        }
        throw timeout || new Error('update_startup');
    }
    function apply(source, names, obsolete) {
        if (options) {
            exec('/bin/sh', [source + '/desktop/macos/install.command'].concat(options), 'update_install',
                {base:root.slice(0, root.lastIndexOf('/'))});
        } else {
            copy(source, root, names);
            obsolete.forEach(function (name) {
                if (names.indexOf(name) < 0) exec('/bin/rm', ['-f', safe(root + '/' + name)], 'update_install');
            });
        }
    }
    try {
        write(home + '/update-owner.json', {pid:Number($.NSProcessInfo.processInfo.processIdentifier), root:root});
        mkdir(safe(job));
        status('update_checking');
        candidate = latest();
        if (!candidate) { status('update_unavailable'); return 'no update'; }
        if (!force && candidate.version === cache.failedVersion) { status('update_available'); return 'failed version skipped'; }
        var settings = json(home + '/updates-settings.json') || {};
        if (!settings.autoUpdate) {
            var alert = $.NSAlert.alloc.init;
            alert.messageText = $('성실삐 업데이트');
            alert.informativeText = $('새 버전 ' + candidate.version + '을 설치할까요? 현재 버전은 ' + current + '입니다. 기록과 설정은 유지됩니다.');
            alert.addButtonWithTitle($('업데이트')); alert.addButtonWithTitle($('나중에'));
            if (Number(alert.runModal) !== 1000) { status('update_available'); return 'declined'; }
        }
        status('update_downloading');
        fetch(candidate.sums, job + '/SHA256SUMS.txt', 262144);
        var sum = updates.checksum(read(job + '/SHA256SUMS.txt'), candidate.name);
        if (candidate.digest && candidate.digest !== sum) throw new Error('update_checksum');
        var zip = job + '/payload.zip';
        fetch(candidate.url, zip, 33554432);
        if (digest(zip) !== sum || sizeOf(zip) !== candidate.size) throw new Error('update_checksum');
        var entries = exec('/usr/bin/unzip', ['-Z1',zip], 'update_checksum').replace(/\r?\n$/, '').split(/\r?\n/);
        validateArchive(entries, exec('/usr/bin/unzip', ['-Z','-l',zip], 'update_checksum'));
        mkdir(job + '/payload');
        exec('/usr/bin/unzip', ['-q',zip,'-d',job + '/payload'], 'update_checksum');
        var source = job + '/payload/WorklogScripts';
        files = payload(source, entries);
        oldFiles = payload(root);
        var next = json(source + '/release.json');
        if (!next || next.version !== candidate.version || next.product !== 'WorklogScripts' || next.platform !== 'macos') throw new Error('update_response');
        if (fm.fileExistsAtPath($(root + '/installed.txt'))) options = installOptions(read(safe(root + '/installed.txt')), root);
        copy(root, backup, oldFiles);
        status('applying');
        stop();
        swapped = true;
        apply(source, files, oldFiles);
        start(candidate.version);
        cache.failedVersion = '';
        status('installed');
        write(job + '/result.json', {status:'installed', version:candidate.version});
        return 'installed';
    } catch (error) {
        var state = 'failed', reason = /^update_[a-z_]+$/.test(error.message) ? error.message : 'update_install';
        if (swapped) {
            try {
                if ((error.exitCode === 124 || error.exitCode === 130) && !json(home + '/instance.json')) throw error;
                stop(); apply(backup, oldFiles, files); start(current); state = 'rolled_back';
            } catch (_) { state = 'recovery_required'; }
            cache.failedVersion = candidate.version;
        }
        status(state === 'failed' ? reason : state);
        write(job + '/result.json', {status:state, error:reason, exitCode:error.exitCode, backup:backup});
        throw new Error(reason + ' (' + state + ')');
    } finally {
        try { fm.removeItemAtPathError($(home + '/update-owner.json'), $()); } finally { lock.unlock; }
    }
}
