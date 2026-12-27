// A previous run may have left a fresh-looking status file in the same directory.
ObjC.import('Foundation');
function run(argv) {
    argv = argv || [];
    var env = $.NSProcessInfo.processInfo.environment;
    function value(key) { return ObjC.unwrap(env.objectForKey(key)); }
    function read(path) {
        var data = $.NSString.stringWithContentsOfFileEncodingError($(path), $.NSUTF8StringEncoding, $());
        var text = ObjC.unwrap(data);
        if (!text) throw new Error('Missing startup record');
        return JSON.parse(text);
    }
    var home = value('WORKLOG_SCRIPTS_HOME'), root = value('WORKLOG_READY_ROOT');
    var instance = read(home + '/instance.json');
    if (argv[0] === '--owner') {
        if (instance.product !== 'WorklogScripts' || instance.root !== root) throw new Error('다른 경로의 성실삐를 먼저 종료해 주세요.');
        return 'owned';
    }
    var pid = Number(value('WORKLOG_READY_PID')), version = read(root + '/release.json').version;
    var status = read(home + '/status.json');
    function matches(record) {
        var age = Date.now() - record.updatedAt;
        return record.product === 'WorklogScripts' && record.ready === true && record.root === root &&
            record.version === version && record.pid === pid && record.ticks >= 2 &&
            typeof record.updatedAt === 'number' && age >= 0 && age <= 3000;
    }
    if (!(pid > 0) || !version || !status.instanceId || status.instanceId !== instance.instanceId ||
        !matches(instance) || !matches(status)) throw new Error('Not ready');
    return 'ready';
}
