// The command-line option and the consent window share the same ownership checks.
ObjC.import('Foundation');
function run(argv) {
    argv = argv || [];
    var env = $.NSProcessInfo.processInfo.environment;
    function value(name) { return ObjC.unwrap(env.objectForKey(name)); }
    var root = value('WORKLOG_AGENT_ROOT'), home = value('WORKLOG_AGENT_HOME'), path = value('WORKLOG_AGENT_PATH');
    if (!root || !home || !path) throw new Error('Missing login item configuration');
    var source = argv[0] === 'remove' ? value('WORKLOG_AGENT_SOURCE') || root : root;
    var module = $.NSString.stringWithContentsOfFileEncodingError($(source + '/desktop/macos/StartupConsent.js'), $.NSUTF8StringEncoding, $());
    var agent = eval(ObjC.unwrap(module))({commandLine:true, root:root, home:home, agentPath:path});
    if (argv[0] === 'remove') return agent.remove();
    agent.register();
    return 'Registered for next login';
}
