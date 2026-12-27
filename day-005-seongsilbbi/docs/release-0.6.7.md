# 성실삐 0.6.7 · Day 005

Mac에서 설치 명령을 실행한 뒤 위젯이 나타나지 않을 때 멈춘 단계를 확인할 수 있습니다. 기존 계정과 업무 기록은 그대로 사용합니다.

## 설치와 진단

1. [macOS 설치 ZIP](https://bbi.hssum.kr/download/macos?download=1)을 새 폴더에 모두 풀고 `Install.command`를 엽니다. 실행 권한이 사라졌거나 터미널이 곧바로 닫히면 해당 폴더에서 터미널을 열고 `/bin/sh ./Install.command`를 실행하세요. Keychain 접근 요청이 떠 있는지도 확인해 주세요.
2. 설치가 중단되면 `[Worklog]` 옆의 단계와 코드를 확인하세요. `manifest`와 `checksum`은 파일 목록과 내용, `stop`은 기존 앱 종료, `launch`는 새 위젯 시작, `login-item`은 로그인 시 실행 등록 단계입니다. 다른 사본이 실행 중이면 메뉴 막대에서 성실삐를 종료한 뒤 다시 시도하세요.
3. `/bin/sh ./Diagnose.command`로 임시 폴더에서 진단할 수 있습니다. Finder의 **이동 → 폴더로 이동**에서 `~/Library/Logs/DailyOddBuilds/WorklogScripts/`를 열어 `last-diagnosis.json`의 단계와 코드를 확인하세요. 원본 로그에는 개인 경로가 들어갈 수 있으니 공유 전 내용을 확인하세요.

## 달라진 점

- 위젯이 시작 직후 종료되거나 응답하지 않는 경우와 이전 실행의 상태가 남은 경우를 구분합니다. 다른 사본의 상태를 새 위젯의 실행 성공으로 처리하지 않습니다.
- 설치 전 필수 파일과 체크섬을 검사하고 설치나 업데이트 실패 시 이전 버전의 복원을 시도합니다. 이전 버전을 다시 실행했다면 실패한 시도의 시작 로그는 `startup.previous.log`에 남습니다.
- 메뉴 막대와 창의 종료 처리, 화면 밖으로 나간 위젯의 위치 복원, Keychain 응답 및 로그인 시 실행 등록을 다듬었습니다.

[Windows 다운로드](https://bbi.hssum.kr/download)도 같은 버전으로 제공합니다. 직접 설치할 때는 버전 번호가 들어간 ZIP을 사용하세요. `update` ZIP은 앱에서 사용하는 파일입니다. ZIP의 SHA-256은 릴리스의 `SHA256SUMS.txt`에서 확인할 수 있습니다.

macOS는 **preview**입니다. Windows에서 셸·모의 프로세스·패키지 검사를 진행했습니다. 실제 Mac의 Finder, Gatekeeper, AppKit, Keychain, 로그인 시 실행과 기기에서의 업데이트는 확인하지 못했습니다.
