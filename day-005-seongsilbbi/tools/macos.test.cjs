// Exercise the packaged JXA logic with only the native boundaries replaced.
// Passing here is not evidence that the Mac frameworks or permissions work.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '../desktop/macos', name), 'utf8');
const root = '/Applications/성실삐 & test (1)/app', home = '/profile';
const nil = { isNil: () => true };

function bridge(file, env = {}, files = {}) {
    const events = [];
    const $ = value => value === undefined ? nil : value;
    $.NSProcessInfo = {processInfo: {environment: {objectForKey: key => env[key] ?? nil}, processIdentifier: 99}};
    $.NSString = {stringWithContentsOfFileEncodingError: name => files[name] ?? nil};
    const ObjC = {
        import() {}, registerSubclass() {},
        unwrap: value => value === nil ? undefined : value,
        deepUnwrap: value => value === nil ? undefined : value,
    };
    const context = { $, ObjC, Ref: () => [], console: {log: line => events.push(line)} };
    vm.runInNewContext(source(file), context, {filename: file});
    return {context, $, events, files};
}

test('readiness belongs to the launched PID, current version and a recent, complete heartbeat', () => {
    const {context, files} = bridge('ready.js', {
        WORKLOG_SCRIPTS_HOME: home, WORKLOG_READY_ROOT: root, WORKLOG_READY_PID: '99',
    });
    const current = {product:'WorklogScripts', root, version:'0.6.6', pid:99, instanceId:'new', ready:true, ticks:4, updatedAt:Date.now()};
    files[root+'/release.json'] = JSON.stringify({version:current.version, platform:'macos', product:current.product});
    files[home+'/instance.json'] = JSON.stringify(current);
    files[home+'/status.json'] = JSON.stringify(current);
    assert.equal(context.run([]), 'ready');
    assert.equal(context.run(['--owner']), 'owned');
    for (const patch of [
        {pid:98}, {version:'0.6.5'}, {instanceId:'old'}, {root:'/other'}, {ready:false},
        {updatedAt:Date.now()+60000}, {updatedAt:Date.now()-60000}, {updatedAt:undefined}, {ticks:undefined},
    ]) {
        files[home+'/status.json'] = JSON.stringify({...current, ...patch});
        assert.throws(() => context.run([]), undefined, JSON.stringify(patch));
    }
    files[home+'/status.json'] = JSON.stringify(current);
    files[home+'/instance.json'] = JSON.stringify({...current,root:'/other'});
    assert.throws(() => context.run(['--owner']));
    delete files[home+'/instance.json'];
    assert.throws(() => context.run([]));
});

test('a timer-driven stop wakes the AppKit event loop even with no user input', () => {
    const {context, $, events} = bridge('Runtime.js');
    $.NSFileManager = {defaultManager:{contentsOfDirectoryAtPathError: () => ['test.json']}};
    $.NSEventTypeApplicationDefined = 15;
    $.NSMakePoint = (x,y) => ({x,y});
    $.NSEvent = {otherEventWithTypeLocationModifierFlagsTimestampWindowNumberContextSubtypeData1Data2: type => ({type})};
    context.home = home;
    context.read = () => ({action:'stop', createdAt:Date.now()});
    context.remove = () => {};
    context.app = {stop: () => events.push('stop'), postEventAtStart: e => events.push('event-'+e.type)};
    context.commands();
    assert.equal(context.stopping, true);
    assert.deepEqual(events.filter(x => /^(stop|event-)/.test(x)), ['stop', 'event-15']);
});

test('a failed stop or nil wake event releases the lock before termination and preserves newer records', () => {
    for (const fails of ['stop','wake']) {
        const {context, $, events} = bridge('Runtime.js');
        context.home = home;
        context.instanceId = 'old';
        context.read = () => ({instanceId:'replacement'});
        context.remove = name => events.push(name);
        context.lock = {get unlock() {events.push('unlock');}};
        $.NSMakePoint = () => ({});
        $.NSEvent = {otherEventWithTypeLocationModifierFlagsTimestampWindowNumberContextSubtypeData1Data2: () => nil};
        context.app = {
            stop() { if (fails === 'stop') throw new Error('stop'); },
            postEventAtStart() { events.push('invalid wake'); },
            terminate() { events.push('terminate'); },
        };
        context.stopApplication();
        context.stopApplication();
        assert.deepEqual(events.filter(s => !s.startsWith('[Worklog]')), ['unlock','terminate']);
    }
});

test('initialization errors are bounded but recovered or already healthy widgets keep running', () => {
    for (const recover of [false,true]) {
        const {context, events} = bridge('Runtime.js');
        context.commands = context.pumpHTTP = context.pumpSignal = context.write = () => {};
        context.status = () => ({});
        context.stopApplication = () => { context.stopping = true; };
        context.render = () => { throw new Error('private document'); };
        for (let i=0; i<3; i++) context.tick();
        assert.equal(context.stopping, false);
        const failing = context.render;
        if (recover) { context.render = () => {}; context.tick(); context.render = failing; }
        for (let i=0; i<8; i++) context.tick();
        assert.equal(context.stopping, !recover);
        assert.doesNotMatch(events.join(' '), /private document/);
    }
});

test('boxed nil is absent and the Keychain data path works without ObjC.cast', () => {
    const {context, $} = bridge('Runtime.js');
    assert.equal(context.textFile('/missing'), '');
    $.NSMutableDictionary = {alloc:{init:{setObjectForKey(){}}}};
    $.SecItemCopyMatching = (_query, output) => {output[0] = {bytes:'{"value":"probe"}'}; return 0;};
    $.NSString.alloc = {initWithDataEncoding: data => data.bytes};
    context.ObjC.castRefToObject = value => value;
    assert.equal(context.keyRead('probe').value, 'probe');
    $.SecItemCopyMatching = () => -25300;
    assert.equal(context.keyRead('probe'), null);
});

test('cleanup still removes the instance and unlocks if saving the widget fails', () => {
    const {context, events} = bridge('Runtime.js');
    context.home = home;
    context.ticks = 8;
    context.ready = true;
    context.widget = {save() {throw new Error('sensitive user content');}, close() {}};
    context.lock = {get unlock() {events.push('unlock');}};
    context.remove = name => events.push(name);
    context.instanceId = 'current';
    context.read = () => ({instanceId:context.instanceId});
    context.shutdown();
    context.shutdown();
    assert.ok(!events.includes('unlock'));
    context.releaseInstance();
    context.releaseInstance();
    assert.equal(events.filter(x => x === 'unlock').length, 1);
    assert.ok(events.includes(home+'/instance.json') && events.includes(home+'/status.json'));
    assert.doesNotMatch(events.join(' '), /sensitive user content/);
});

test('a missing or inaccessible look-and-feel setting cannot break startup', () => {
    const core = vm.runInNewContext(source('Core.js'));
    const themes = JSON.parse(fs.readFileSync(path.join(__dirname, '../desktop/themes.json'), 'utf8'));
    assert.equal(core.design({color:1234, text:{}}, themes).color, themes.cream.color);
});

test('the date sent to the API is ISO even on a Mac with a different en-CA date order', () => {
    const real = new Intl.DateTimeFormat('en-US', {year:'numeric', month:'2-digit', day:'2-digit', timeZone:'Asia/Seoul'});
    const core = vm.runInNewContext(source('Core.js'), {Intl:{DateTimeFormat:function(){return real;}}});
    assert.equal(core.date(Date.parse('2026-12-26T19:00:00Z'), 'Asia/Seoul'), '2026-12-27');
});

test('a failed Keychain write neither sends a command nor leaves the timer busy', () => {
    const {context, $, events} = bridge('Runtime.js');
    $.NSUUID = {UUID:{UUIDString:'request-id'}};
    context.session = {uid:'local'};
    context.snapshot = {state:{revision:2}};
    context.keySave = () => { throw new Error('private record'); };
    context.api = () => assert.fail('must not send an unrecorded command');
    context.send('pause');
    assert.equal(context.busy, false);
    assert.equal(context.pending, null);
    assert.match(context.message, /Keychain/);
    assert.doesNotMatch(events.join(' '), /private record/);
});

test('a stop queued for an older PID cannot close a replacement instance', () => {
    const {context, $} = bridge('Runtime.js');
    $.NSFileManager = {defaultManager:{contentsOfDirectoryAtPathError: () => ['test.json']}};
    context.home = home;
    context.read = () => ({action:'stop', createdAt:Date.now(), pid:77});
    context.remove = () => {};
    context.commands();
    assert.equal(context.stopping, false);
    context.instanceId = 'new';
    context.read = () => ({action:'stop', createdAt:Date.now(), pid:99, instanceId:'old'});
    context.commands();
    assert.equal(context.stopping, false);
});

test('login item management refuses unrelated or unreadable entries and accepts escaped paths', () => {
    const {context, $, files, events} = bridge('startup.js', {
        WORKLOG_AGENT_PATH:'/agent.plist', WORKLOG_AGENT_ROOT:root, WORKLOG_AGENT_HOME:home,
    });
    files[root+'/desktop/macos/StartupConsent.js'] = source('StartupConsent.js');
    $.NSFileManager = {defaultManager:{
        fileExistsAtPath: () => true,
        attributesOfItemAtPathError: () => ({objectForKey: () => type}),
        removeItemAtPathError() { events.push('removed'); return true; },
    }};
    let agent = nil, type = 'NSFileTypeRegular';
    $.NSDictionary = {dictionaryWithContentsOfFile: () => agent};
    assert.throws(() => context.run([]));
    assert.equal(context.run(['remove']), 'not-owned');
    agent = {isNil:()=>false, Label:'com.dailyoddbuilds.worklog-scripts', ProgramArguments:['/usr/bin/osascript','-l','JavaScript','/other/Runtime.js']};
    assert.throws(() => context.run([]));
    assert.equal(context.run(['remove']), 'not-owned');
    assert.deepEqual(events, []);
    agent.ProgramArguments[3] = root + '/desktop/macos/Runtime.js';
    agent.ProgramArguments.push('--unexpected');
    assert.equal(context.run(['remove']), 'not-owned');
    agent.ProgramArguments.pop();
    type = 'NSFileTypeSymbolicLink';
    assert.equal(context.run(['remove']), 'not-owned');
    assert.throws(() => context.run([]));
    type = 'NSFileTypeRegular';
    assert.equal(context.run(['remove']), 'removed');
    assert.deepEqual(events, ['removed']);
});

test('the updater preserves isolated receipts and refuses a mismatched destination', () => {
    const {context} = bridge('Update.js');
    const receipt = 'WorklogScripts\n' + root + '\nisolated\n';
    assert.deepEqual([...context.installOptions(receipt, root)], ['--update', '--isolated']);
    assert.deepEqual([...context.installOptions(receipt.replace('isolated','standard'), root)], ['--update']);
    assert.throws(() => context.installOptions(receipt, '/elsewhere/app'));
    assert.throws(() => context.installOptions('WorklogScripts\n/elsewhere\nstandard\n', '/elsewhere'));
});

test('the updater accepts both shasum markers only for the exact digest and file', () => {
    const {context} = bridge('Update.js');
    const record = {hash:'a'.repeat(64), name:'desktop/macos/Core.js'};
    for (const separator of ['  ', ' *']) {
        const line = record.hash + separator + record.name;
        assert.equal(context.matchesDigest(line, record), true);
        assert.equal(context.matchesDigest(line + '.bak', record), false);
        assert.equal(context.matchesDigest(line.replace(/^a/, 'b'), record), false);
    }
    assert.equal(context.matchesDigest(record.hash + ' ' + record.name, record), false);
});

test('updater rejects inconsistent, unsafe or unpackable ZIPs before replacing any files', () => {
    const {context} = bridge('Update.js');
    const good = ['WorklogScripts/Install.command', 'WorklogScripts/payload.sha256'];
    const listing = (names, mode = '-rwxr-xr-x', size = 17) => names.map(n => mode+'  2.0 unx '+size+' b- 13 defN 80-Jan-01 00:00 '+n).join('\n');
    assert.doesNotThrow(() => context.validateArchive(good, listing(good)));
    for (const name of ['WorklogScripts/../bad','WorklogScripts/./bad','WorklogScripts//bad',
                         'WorklogScripts/install.command','WorklogScripts/Install.command','other/file']) {
        const names = good.concat(name);
        assert.throws(() => context.validateArchive(names, listing(names)));
    }
    assert.throws(() => context.validateArchive(good, listing(good, 'lrwxrwxrwx')));
    assert.throws(() => context.validateArchive(good, listing(good, '-rw-r--r--', 40000000)));
    assert.throws(() => context.validateArchive(good, listing(good.slice(1))));
});

test('updater checks complete process paths and two advancing records from one launch', () => {
    const {context} = bridge('Update.js');
    const file = root + '/desktop/macos/Runtime.js';
    assert.equal(context.hasScript('/usr/bin/osascript -l JavaScript ' + file + '\n', file), true);
    for (const cmd of [file + '.bak', '/else' + file, '']) assert.equal(context.hasScript(cmd, file), false);
    const first = {product:'WorklogScripts',root,version:'0.6.7',ready:true,pid:99,instanceId:'abc',ticks:4,updatedAt:1000};
    const next = {...first, ticks:8, updatedAt:2000};
    const check = patch => context.advanced(first, {...next,...patch}, root, '0.6.7', 999, 2100);
    assert.equal(check({}), true);
    for (const patch of [{product:'other'},{ready:false},{pid:100},{root:'/else'},{version:'0.6.6'},
        {instanceId:undefined},{instanceId:'different'},{ticks:4},{updatedAt:1000},{updatedAt:4000}]) {
        assert.equal(check(patch), false);
    }
});

test('update lookup paginates only on the fixed release API and removes transient headers', () => {
    const {context, $, files, events} = bridge('Update.js');
    files[root+'/release.json'] = JSON.stringify({product:'WorklogScripts',platform:'macos',version:'0.6.6'});
    files[root+'/desktop/updates.js'] = fs.readFileSync(path.join(__dirname,'../desktop/updates.js'),'utf8');
    // Keep the real update script, channel selector, lock and cache paths. Only stub Foundation I/O.
    context.$ = Object.assign(function (v) {
        if (typeof v !== 'string') return $(v);
        const s = new String(v);
        s.writeToFileAtomicallyEncodingError = dest => { files[dest] = v; return true; };
        return s;
    }, $);
    $.NSProcessInfo.processInfo.environment.mutableCopy = {setObjectForKey(){}};
    context.$.NSUUID = {UUID:{UUIDString:'job'}};
    context.$.NSFileManager = {defaultManager:{
        createDirectoryAtPathWithIntermediateDirectoriesAttributesError: () => true,
        attributesOfItemAtPathError: p => files[p] ? {isNil:()=>false,objectForKey:()=>files[p].length} : nil,
        removeItemAtPathError: p => {delete files[p]; return true;},
    }};
    context.$.NSDistributedLock = {lockWithPath: () => ({tryLock:true,get unlock(){events.push('unlocked');}})};
    context.$.NSFileHandle = {fileHandleForReadingAtPath:()=>null,fileHandleForWritingAtPath:()=>null};
    context.$.NSPipe = {get pipe(){return {fileHandleForReading:{}};}};
    context.$.NSString.alloc = {initWithDataEncoding:value=>value};
    let status = 200;
    context.$.NSTask = {alloc:{get init(){return {
        terminationStatus:0,
        get launch() {
            assert.equal(String(this.launchPath), '/usr/bin/curl');
            const args = this.arguments, url = args.at(-1);
            events.push(url);
            files[args[args.indexOf('-o')+1]] = '[]';
            files[args[args.indexOf('-D')+1]] = url.endsWith('=1') ? 'Link: <https://example.invalid/>; rel="next"\r\n' : '';
            this.standardOutput.fileHandleForReading.readDataToEndOfFile = url+'\n'+status;
        },
    };}}};
    const api = 'https://api.github.com/repos/hssum9409/daily_odd_builds-public/releases?per_page=100&page=';
    assert.equal(context.run([root,home]), 'no update');
    assert.deepEqual(events,[api+'1',api+'2','unlocked']);
    assert.equal(JSON.parse(files[home+'/updates.json']).status,'update_unavailable');
    assert.equal(context.run([root,home]), 'cached');
    status = 429;
    assert.throws(() => context.run([root,home,'--force']), /update_rate_limit/);
    assert.equal(JSON.parse(files[home+'/updates.json']).status,'update_rate_limit');
    assert.equal(context.run([root,home,'--force']), 'rate limited');
    assert.deepEqual(events,[api+'1',api+'2','unlocked',api+'1','unlocked']);
    delete files[home+'/updates.json'];
    let reads = 0;
    context.$.NSDistributedLock = {lockWithPath: () => ({tryLock:false,
        get lockDate(){return {isNil:()=>false,timeIntervalSinceNow:++reads === 1 ? -601 : -1};},
        get breakLock(){assert.fail('new lock must not be broken');},
    })};
    assert.equal(context.run([root,home]), 'busy');
    assert.ok(!Object.keys(files).some(f=>f.endsWith('.headers')||f.endsWith('releases.json')||f.endsWith('update-owner.json')));
});

test('startup does not launch duplicate token refresh tasks while the network is down', () => {
    const {context} = bridge('Runtime.js');
    context.session = {uid:'local'};
    let launches = 0;
    context.startSignal = () => { launches++; };
    context.jobs = [{}];
    context.pumpSignal();
    assert.equal(launches,0);
    context.jobs = [];
    context.pumpSignal();
    context.pumpSignal();
    assert.equal(launches,1);
});

test('a new lock without a heartbeat is never broken and a failed boot releases its own lock', () => {
    const {context, $, events, files} = bridge('Runtime.js', {WORKLOG_SCRIPTS_ROOT:root,WORKLOG_SCRIPTS_HOME:home});
    context.mkdir = () => {};
    files[root+'/desktop/macos/Core.js'] = source('Core.js');
    files[root+'/release.json'] = '{"product":"WorklogScripts","version":"0.6.6","platform":"macos"}';
    files[root+'/config/firebase.json'] = '{}';
    const lock = {tryLock:false,lockDate:{timeIntervalSinceNow:-1},get breakLock(){events.push('broken');},get unlock(){events.push('released');}};
    $.NSDistributedLock = {lockWithPath: () => lock};
    assert.throws(() => context.run([]), /already starting/);
    assert.ok(!events.includes('broken') && !events.includes('released'));
    let ageReads = 0;
    Object.defineProperty(lock, 'lockDate', {get() { return {timeIntervalSinceNow:++ageReads === 1 ? -60 : -1}; }});
    assert.throws(() => context.run([]), /already starting/);
    assert.ok(!events.includes('broken') && !events.includes('released'));
    lock.tryLock = true;
    $.NSUUID = {UUID:{UUIDString:'new'}};
    context.write = (p,v) => {files[p]=JSON.stringify(v);};
    context.remove = p => {delete files[p];};
    $.NSApplication = {sharedApplication:{setActivationPolicy(){throw new Error('not for the log');}}};
    assert.throws(() => context.run([]), /appkit/);
    assert.equal(events.filter(s=>s==='released').length,1);
    assert.equal(files[home+'/instance.json'], undefined);
    assert.doesNotMatch(events.join(' '), /not for the log/);
});

test('show recenters only a panel no longer reachable on any display', () => {
    const {context, $, events} = bridge('Runtime.js');
    const rect = (x,y,width,height) => ({origin:{x,y},size:{width,height}});
    const displays = [rect(0,0,1440,900),rect(-1920,0,1920,1080)];
    $.NSScreen = {screens:{count:2,objectAtIndex:i=>({visibleFrame:displays[i]})}};
    context.app = {activateIgnoringOtherApps(){}};
    context.panel = {frame:rect(-600,200,310,86),get center(){events.push('center');},makeKeyAndOrderFront(){events.push('show');}};
    context.show();
    context.panel.frame = rect(2500,200,310,86);
    context.show();
    assert.deepEqual(events,['show','center','show']);
});
