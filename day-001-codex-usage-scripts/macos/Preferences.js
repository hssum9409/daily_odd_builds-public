/* 설치 언어는 새 프로필에만 적용하고, 시작 등록 동의는 기존 프로필에도 기억한다. */
ObjC.import('Foundation');
function run(args){
    var path=args[0]+'/settings.json',fm=$.NSFileManager.defaultManager,exists=fm.fileExistsAtPath($(path));
    // 재설치 때 사용자가 선택한 언어와 알 수 없는 확장 설정도 그대로 둔다.
    if(exists && args[3]!=='1')return;
    var config;
    try {
        var source=exists?path:args[1]+'/defaults.json';
        var text=ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError($(source),$.NSUTF8StringEncoding,$()));
        config=JSON.parse(text.replace(/^\uFEFF/,''));
        if(!config || typeof config!=='object' || Array.isArray(config))throw new Error('Invalid preferences');
    } catch (_) {
        if(!exists)throw new Error('Cannot read defaults.json. Extract the entire installer ZIP.');
        console.log('Could not read settings.json. Existing preferences were left untouched.');
        return;
    }
    if(!exists && ['ko','en','zh','ja'].indexOf(args[2])>=0)config.language=args[2];
    if(args[3]==='1')config.startupPromptDismissed=true;
    if(!$(JSON.stringify(config,null,2)).writeToFileAtomicallyEncodingError($(path),true,$.NSUTF8StringEncoding,$()))throw new Error('Could not save installer preferences');
}
