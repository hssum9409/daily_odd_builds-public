/* 별도 JXA 도우미: 공개 릴리스 확인 → 검증 → 자기 모니터 종료 → 교체/복구. */
ObjC.import('Foundation');ObjC.import('AppKit');
function run(argv) {
    var root=argv[0].replace(/\/+$/,''),home=argv[1].replace(/\/+$/,''),force=argv.indexOf('--force')>=0, fm=$.NSFileManager.defaultManager;
    var phase='update_download', exitCode=null;
    if(root[0]!=='/' || home[0]!=='/')throw new Error('update_install');
    function missing(v){return v===null || v===undefined || (typeof v.isNil==='function' && v.isNil());}
    function read(p){
        var v=$.NSString.stringWithContentsOfFileEncodingError($(p),$.NSUTF8StringEncoding,$());
        return missing(v)?'':(ObjC.unwrap(v)||'').replace(/^\uFEFF/,'');
    }
    function json(p){try{return JSON.parse(read(p));}catch(_){return null;}}
    function write(p,v){if(!$(JSON.stringify(v,null,2)).writeToFileAtomicallyEncodingError($(p),true,$.NSUTF8StringEncoding,$()))throw new Error('update_install');}
    function fileSize(p){
        var attributes=fm.attributesOfItemAtPathError($(p),$());
        if(missing(attributes))throw new Error('update_download');
        var size=Number(ObjC.unwrap(attributes.objectForKey($.NSFileSize)));
        if(!Number.isSafeInteger(size)||size<0)throw new Error('update_download');
        return size;
    }
    // 새 작업 폴더에도 attributes 사전 대신 NSNull이 전달되지 않도록 bridged nil을 쓴다.
    function mkdir(p){if(!fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError($(p),true,$(),$()))throw new Error('update_install');}
    function exec(path,args,installBase,cwd){
        var p=$.NSTask.alloc.init,out=$.NSPipe.pipe,environment=$.NSProcessInfo.processInfo.environment.mutableCopy;
        // argv로 받은 프로필과 설치 위치를 자식에도 전달한다. 포터블/별도 QA 프로필을 섞지 않는다.
        environment.setObjectForKey($(home),$('CODEX_USAGE_SCRIPTS_HOME'));
        environment.setObjectForKey($(root),$('CODEX_USAGE_SCRIPTS_ROOT'));
        environment.removeObjectForKey($('CODEX_USAGE_SCRIPTS_LAUNCH_DIR'));
        if(installBase!==undefined){
            if(installBase)environment.setObjectForKey($(installBase),$('CODEX_USAGE_SCRIPTS_INSTALL_BASE'));
            else environment.removeObjectForKey($('CODEX_USAGE_SCRIPTS_INSTALL_BASE'));
        }
        if(path==='/usr/bin/unzip')environment.setObjectForKey($('C'),$('LC_ALL'));
        p.currentDirectoryPath=$(cwd || '/tmp');
        p.standardInput=$.NSFileHandle.fileHandleForReadingAtPath($('/dev/null'));
        p.environment=environment;p.launchPath=$(path);p.arguments=$(args);p.standardOutput=out;p.standardError=$.NSFileHandle.fileHandleForWritingAtPath($('/dev/null'));
        p.launch;var bytes=out.fileHandleForReading.readDataToEndOfFile;p.waitUntilExit;
        var code=Number(p.terminationStatus);
        // ps가 PID를 더 이상 찾지 못한 경우를 프로세스 검사 자체의 오류와 구별한다.
        if(path==='/bin/ps' && code===1 && Number(bytes.length)===0)return '';
        if(code!==0){exitCode=code;throw new Error(phase);}
        return ObjC.unwrap($.NSString.alloc.initWithDataEncoding(bytes,$.NSUTF8StringEncoding))||'';
    }
    mkdir(safe(home));
    var ScriptUpdates=eval(read(root+'/common/updates.js')+'\nScriptUpdates;');
    var current=(json(root+'/defaults.json')||{}).version,cache=json(home+'/updates.json')||{},now=Date.now()/1000;
    if(!ScriptUpdates || !ScriptUpdates.version(current))throw new Error('update_response');
    if(cache.blockedUntil>now && cache.blockedUntil<=now+86400)return 'rate limited';
    if(!force && cache.nextCheck>now && cache.nextCheck<=now+86400)return 'cached';
    var lock=$.NSDistributedLock.lockWithPath($(home+'/update.lock'));
    if(missing(lock))throw new Error('update_install');
    if(!lock.tryLock){
        // 조회/교체는 수분 안에 끝난다. 비정상 종료 후의 오래된 잠금만 복구한다.
        var date=lock.lockDate,age=missing(date)?0:-Number(date.timeIntervalSinceNow);
        var owner=json(home+'/update-owner.json'),live=false;
        if(owner && Number.isInteger(owner.pid) && owner.pid>0){
            try{live=exec('/bin/ps',['-ww','-p',String(owner.pid),'-o','command=']).indexOf(owner.root+'/macos/Update.js')>=0;}
            catch(_){return 'busy';}
        }
        if(live)return 'busy';
        var latestLock=lock.lockDate;
        if(!(age>=600) || missing(latestLock) || !(-Number(latestLock.timeIntervalSinceNow)>=600))return 'busy';
        lock.breakLock;if(!lock.tryLock)return 'busy';
    }
    var jobId=ObjC.unwrap($.NSUUID.UUID.UUIDString),job=home+'/updates/'+jobId,backup=job+'/backup',files=[],oldFiles=[],swapped=false,candidate=null;
    cache.nextCheck=now+21600;
    function status(s){cache.status=s;write(home+'/updates.json',cache);}
    function fetch(url,path,max){
        if(!/^https:\/\/(api\.github\.com|github\.com)\//.test(url))throw new Error('update_download');
        var headerFile=path+'.headers',result,headers;
        try {
            result=exec('/usr/bin/curl',['--disable','--silent','--show-error','--location','--proto','=https','--proto-redir','=https',
                '--connect-timeout','10','--max-time','30','--max-filesize',String(max),'-A','CodexUsageMonitorScripts-Updater',
                '-D',headerFile,'-o',path,'--write-out','%{url_effective}\n%{http_code}',url]).split('\n');
            headers=read(headerFile);
        } finally { fm.removeItemAtPathError($(headerFile),$()); }
        var final=result[0],code=Number(result[1]);
        if(!/^https:\/\/(api\.github\.com|github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//.test(final) || fileSize(path)>max)throw new Error('update_download');
        if(code===403 || code===429){var matches=headers.match(/^retry-after:\s*(.+)$/gim)||[],retry=matches.length?matches[matches.length-1].replace(/^retry-after:\s*/i,'').trim():'',seconds=/^\d+$/.test(retry)?Number(retry):Math.max(0,(Date.parse(retry)-Date.now())/1000);cache.blockedUntil=now+Math.min(86400,Math.max(21600,Number.isFinite(seconds)?seconds:21600));cache.nextCheck=cache.blockedUntil;throw new Error('update_rate_limit');}
        if(code!==200)throw new Error('update_network');
        return headers;
    }
    function latest(){
        var best=null, path=job+'/releases.json';
        try {
            for(var page=1;page<=10;page++){
                // Only use the next relation as a signal. Keep every request on this repository.
                var headers=fetch(ScriptUpdates.api+'&page='+page,path,4194304);
                var item=ScriptUpdates.select(json(path),best?best.version:current,'macos');
                if(item)best=item;
                if(!/^link:.*rel="next"/im.test(headers))return best;
            }
            throw new Error('update_response');
        } finally { fm.removeItemAtPathError($(path),$()); }
    }
    function digest(path){
        if(fm.isExecutableFileAtPath($('/usr/bin/shasum')))return exec('/usr/bin/shasum',['-a','256',path]).split(/\s/)[0];
        return exec('/usr/bin/openssl',['dgst','-sha256',path]).trim().split(/\s+/).pop();
    }
    function safe(path){
        if(!path || path[0]!=='/' || /\/\.{1,2}(?:\/|$)/.test(path))throw new Error('update_install');
        var p=path;
        while(p && p!=='/'){
            var attr=fm.attributesOfItemAtPathError($(p),$());
            if(!missing(attr) && ObjC.unwrap(attr.objectForKey($.NSFileType))==='NSFileTypeSymbolicLink')throw new Error('update_install');
            p=p.slice(0,p.lastIndexOf('/'));
        }
        return path;
    }
    function payload(path){
        var names=[],seen=Object.create(null),hashes=[];
        read(safe(path+'/payload.sha256')).replace(/\r?\n$/,'').split(/\r?\n/).forEach(function(line){
            var m=/^([a-f0-9]{64})  ([a-zA-Z0-9_][a-zA-Z0-9_./-]*)$/.exec(line);
            if(!m || /(\.\.|\/\/|\/\.|\/$|^windows\/|^installed\.txt$|^payload\.sha256$)/i.test(m[2]) ||
                seen[m[2].toLowerCase()])throw new Error('update_checksum');
            safe(path+'/'+m[2]);
            seen[m[2].toLowerCase()]=true;names.push(m[2]);hashes.push(m[1]);
        });
        ['macos/Monitor.js','macos/Settings.js','macos/Setup.js','macos/Preferences.js','macos/Update.js',
            'macos/install.command','macos/run.command','macos/setup.command','macos/stop.command','macos/settings.command',
            'macos/uninstall.command','macos/update.command','macos/once.command','macos/remove-startup.command',
            'defaults.json','ui.json','strings.json','common/core.js','common/updates.js',
            'assets/gp-chan-face.png','assets/gp-chan-monitor.png','LICENSE','docs/licenses/MIT.ko.txt',
            'docs/licenses/MIT.ja.txt','docs/licenses/MIT.zh.txt'].forEach(function(n){
            if(names.indexOf(n)<0)throw new Error('update_checksum');
        });
        if(fm.isExecutableFileAtPath($('/usr/bin/shasum'))){
            // Only validated ASCII relative names reach shasum. One Perl process per manifest.
            var lines=exec('/usr/bin/shasum',['-a','256'].concat(names),undefined,path).replace(/\r?\n$/,'').split(/\r?\n/);
            if(lines.length!==names.length)throw new Error('update_checksum');
            names.forEach(function(n,i){
                if(lines[i]!==hashes[i]+'  '+n && lines[i]!==hashes[i]+' *'+n)throw new Error('update_checksum');
            });
        } else {
            names.forEach(function(n,i){if(digest(path+'/'+n)!==hashes[i])throw new Error('update_checksum');});
        }
        return names;
    }
    function copy(from,to,names){
        names.concat(['payload.sha256']).forEach(function(n){
            var dest=safe(to+'/'+n),temp=safe(dest+'.new-'+jobId),slash=n.lastIndexOf('/');
            mkdir(slash<0?to:to+'/'+n.slice(0,slash));
            var existing=fm.attributesOfItemAtPathError($(dest),$());
            if((!missing(existing) && ObjC.unwrap(existing.objectForKey($.NSFileType))!=='NSFileTypeRegular') ||
                fm.fileExistsAtPath($(temp)))throw new Error('update_install');
            // 포터블 폴더의 사용자 파일을 보존하며, 파일 단위로 완성된 사본만 교체한다.
            try {
                exec('/bin/cp',['-f',safe(from+'/'+n),temp]);
                if(/\.command$/.test(n))exec('/bin/chmod',['755',temp]);
                exec('/bin/mv',['-f',temp,dest]);
            } finally { if(fm.fileExistsAtPath($(temp)))fm.removeItemAtPathError($(temp),$()); }
        });
    }
    function monitorAlive(record) {
        if(!Number.isInteger(record.pid) || record.pid<=0 || record.root!==root)throw new Error('update_shutdown');
        var line=exec('/bin/ps',['-ww','-p',String(record.pid),'-o','command=']);
        if(!line)return false;
        var expected=root+'/macos/Monitor.js',index=line.indexOf(expected);
        if(index<0 || (index>0 && !/\s/.test(line[index-1])) || !/^(?:\s|$)/.test(line.slice(index+expected.length)))throw new Error('update_shutdown');
        return true;
    }
    function stop(){
        phase='update_shutdown';
        var path=home+'/instance.json',record=json(path);
        if(!record){
            if(fm.fileExistsAtPath($(path)) || fm.fileExistsAtPath($(home+'/instance.lock')))throw new Error('update_shutdown');
            return;
        }
        if(!monitorAlive(record)){
            var last=json(path);
            if(fm.fileExistsAtPath($(home+'/instance.lock')) || !last || last.id!==record.id || last.pid!==record.pid || last.root!==root || !fm.removeItemAtPathError($(path),$()))throw new Error('update_shutdown');
            return;
        }
        exec('/usr/bin/osascript',['-l','JavaScript',root+'/macos/Monitor.js','--stop']);
        var end=Date.now()+25000;
        while(fm.fileExistsAtPath($(path)) || fm.fileExistsAtPath($(home+'/instance.lock'))){
            if(Date.now()>=end)throw new Error('update_shutdown');
            $.NSThread.sleepForTimeInterval(0.2);
        }
    }
    function start(expected){
        phase='update_startup';
        var started=Math.floor(Date.now()/1000);
        try {exec('/bin/sh',[root+'/macos/run.command','--startup']);}
        catch(error){if(exitCode!==124)throw error;}
        var end=Date.now()+30000,first=null;
        while(Date.now()<end){
            var r=json(home+'/instance.json');
            if(r && r.id && r.ready && r.version===expected && r.root===root &&
                Number.isFinite(r.heartbeat) && r.heartbeat>=started && r.heartbeat<=Date.now()/1000 && Date.now()/1000-r.heartbeat<=15){
                if(first && r.id===first.id && r.pid===first.pid && r.heartbeat>first.heartbeat && monitorAlive(r)){
                    exitCode=null;return;
                }
                first=r;
            }
            $.NSThread.sleepForTimeInterval(0.25);
        }
        throw new Error('update_startup');
    }
    var installBase;
    function checkDestination(){
        if(!fm.fileExistsAtPath($(root+'/installed.txt')))return;
        var receipt=read(safe(root+'/installed.txt')).split(/\r?\n/);
        if(receipt[0]!=='CodexUsageMonitorScripts' || receipt[1]!==root)throw new Error('update_install');
        var standard=ObjC.unwrap($.NSHomeDirectory())+'/Library/Application Support/DailyOddBuilds/CodexUsageMonitorScripts/app';
        installBase=root===standard?'':root.slice(0,root.lastIndexOf('/'));
        if(installBase && !/\/CodexUsageMonitorScripts$/.test(root))throw new Error('update_install');
    }
    function apply(source,names,obsolete){
        phase='update_install';
        swapped=true;
        if(installBase!==undefined)exec('/bin/sh',[source+'/macos/install.command'],installBase);
        else{
            copy(source,root,names);
            obsolete.forEach(function(n){if(names.indexOf(n)<0)exec('/bin/rm',['-f',safe(root+'/'+n)]);});
        }
    }
    try {
        write(home+'/update-owner.json',{pid:Number($.NSProcessInfo.processInfo.processIdentifier),root:root});mkdir(job);
        status('update_checking');candidate=latest();
        if(!candidate){status('update_unavailable');return 'no update';}
        if(!force && candidate.version===cache.failedVersion){status('update_failed');return 'failed version skipped';}
        var settings=json(home+'/settings.json')||{},strings=json(root+'/strings.json'),words=strings[settings.language]||strings.ko;
        if(!settings.autoUpdate){var alert=$.NSAlert.alloc.init;alert.messageText=$(words.update_title);alert.informativeText=$(words.update_body.replace('{old}',current).replace('{new}',candidate.version));alert.addButtonWithTitle($(words.update_now));alert.addButtonWithTitle($(words.startup_later));if(Number(alert.runModal)!==1000){status('update_available');return 'declined';}}
        status('update_downloading');fetch(candidate.sums,job+'/SHA256SUMS.txt',262144);
        var sum;
        try { sum=ScriptUpdates.checksum(read(job+'/SHA256SUMS.txt'),candidate.name); }
        catch(_){throw new Error('update_checksum');}
        if(candidate.digest && candidate.digest!==sum)throw new Error('update_checksum');fetch(candidate.url,job+'/payload.zip',33554432);
        phase='update_checksum';
        if(digest(job+'/payload.zip')!==sum || fileSize(job+'/payload.zip')!==candidate.size)throw new Error('update_checksum');
        var entries=exec('/usr/bin/unzip',['-Z1',job+'/payload.zip']).replace(/\r?\n$/,'').split(/\r?\n/),seen=Object.create(null);
        if(entries.length>256)throw new Error('update_checksum');
        entries.forEach(function(n){
            if(!/^CodexUsageMonitorScripts\/[a-zA-Z0-9_][a-zA-Z0-9_./-]*$/.test(n) || /(\.\.|\/\/|\/\.|\/$)/.test(n) || seen[n.toLowerCase()])throw new Error('update_checksum');
            seen[n.toLowerCase()]=true;
        });
        var listing=exec('/usr/bin/unzip',['-Z','-l',job+'/payload.zip']),count=0,total=0;
        listing.split(/\r?\n/).forEach(function(line){
            if(!/^[a-z-][rwxstST-]{9}\s/.test(line))return;
            var parts=line.split(/\s+/);
            if(!/^-[rwx-]{9}$/.test(parts[0]) || !/^\d+$/.test(parts[3]) ||
                parts[parts.length-1]!==entries[count++])throw new Error('update_checksum');
            total+=Number(parts[3]);
        });
        if(count!==entries.length || !Number.isSafeInteger(total) || total>67108864)throw new Error('update_checksum');
        mkdir(job+'/payload');exec('/usr/bin/unzip',['-q',job+'/payload.zip','-d',job+'/payload']);var source=job+'/payload/CodexUsageMonitorScripts';files=payload(source);oldFiles=payload(root);
        if(files.length+1!==entries.length || files.concat(['payload.sha256']).some(function(n){return entries.indexOf('CodexUsageMonitorScripts/'+n)<0;}))throw new Error('update_checksum');
        if((json(source+'/defaults.json')||{}).version!==candidate.version)throw new Error('update_response');
        phase='update_install';checkDestination();copy(root,backup,oldFiles);
        status('applying');stop();apply(source,files,oldFiles);start(candidate.version);
        cache.failedVersion='';status('installed');write(job+'/result.json',{status:'installed',version:candidate.version});return 'installed';
    } catch(error){
        var state='failed',reason=/^update_[a-z_]+$/.test(error.message)?error.message:phase;
        var report={error:reason,exitCode:exitCode,backup:backup};
        if(swapped){
            try{
                // 실행 확인에 실패했지만 아직 시작 중인 프로세스일 수 있다. 확인할 대상이 없으면
                // 백업을 보존하고, 시작 중인 파일을 덮어쓰는 자동 복구를 하지 않는다.
                if((exitCode===124 || exitCode===130) && !json(home+'/instance.json'))throw new Error('update_startup');
                exitCode=null;stop();apply(backup,oldFiles,files);start(current);state='rolled_back';
            }
            catch(_){state='recovery_required';report.recoveryError=phase;report.recoveryExitCode=exitCode;}
        }
        if(swapped && candidate)cache.failedVersion=candidate.version;
        status(state==='recovery_required'?state:reason);report.status=state;write(job+'/result.json',report);return state;
    } finally {
        try { fm.removeItemAtPathError($(home+'/update-owner.json'),$()); }
        finally { lock.unlock; }
    }
}
