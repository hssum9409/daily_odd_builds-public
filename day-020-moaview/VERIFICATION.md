# 모아뷰 0.8.1 검증 범위

[Windows 11 x64 배포 파일](https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day020-moaview-v0.8.1) · [원본 릴리즈](https://github.com/hssum9409/MoaView/releases/tag/v0.8.1) · [원본 커밋](https://github.com/hssum9409/MoaView/commit/dda9b5f7dd65913cf461d485131995371001fef0)

Day 020은 별도 빌드 번호를 붙이지 않고 검증한 0.8.1을 제공합니다. 두 장소에서 받는 같은 이름의 파일은 내용과 SHA-256이 같습니다. 프로그램의 업데이트 확인은 계속 모아뷰 전용 저장소를 사용합니다. 포털 달력의 기록일은 2026년 10월 31일이며, 0.8.1을 게시한 날은 한국 시간 2026년 12월 24일입니다.

## 로컬에서 확인한 동작

- .NET 테스트 237개와 배포 도구 테스트 13개를 통과했습니다. 포터블과 설치판의 앱 파일 336개를 비교했습니다.
- 0.8.0에서 업데이트를 찾아 설치 파일을 내려받고 검증했습니다. 실제 설치 시험에서 0.8.1로 올리기, 파일 잠금으로 설치가 실패했을 때 이전 파일 복원, 구버전 덮어쓰기 차단, 제거를 확인했습니다.
- 기본 Windows 재생과 선택 미디어 확장, 백그라운드 설치와 실행 중 완료 알림을 확인했습니다. 테스트 전후 파일 연결 85종과 기존 사용자 선택 61건은 동일했습니다.
- RAW 원본 61개로 검사했습니다. 45개는 내장 미리보기로, 16개는 직접 현상으로 열렸습니다. 전체 크기 현상 58개, 가로와 세로를 각각 절반으로 줄인 초대형 원본 3개입니다. 검증에 사용한 카메라 원본은 배포하지 않습니다.
- Day 020 화면을 준비하며 별도 폴더 네 곳에 서로 다른 이미지를 넣어 2×2로 열었습니다. 오른쪽 두 칸을 병합하고 분리한 뒤 기존 네 칸에 같은 파일이 돌아온 것을 확인했습니다.

[기능 검사 내역](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/VERIFICATION-0.8.1.md) · [같은 자료로 비교한 성능 결과](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/PERFORMANCE.md) · [빌드와 검사 명령](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/RELEASING.md)

## 다운로드 파일 확인

| 파일 | 크기(바이트) | SHA-256 |
|---|---:|---|
| [MoaView-0.8.1-Setup-x64.exe](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-Setup-x64.exe) | 79,967,678 | `7ec18fb99fdaef8fe6d34a3bd8dbc1f52cab20b99c356ef553608ea08a00534f` |
| [MoaView-0.8.1-samples.zip](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-samples.zip) | 1,896,975 | `cdf1b767f870415de727ebdf65e8317f952fc108441da7b9c840b345c78b3e68` |
| [MoaView-0.8.1-source.zip](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-source.zip) | 662,927 | `2d69e82b8ed73e62ce22a5602acf24751d43d7667066fa65d631c10f30fd8766` |
| [MoaView-0.8.1-win-x64.zip](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-win-x64.zip) | 87,566,429 | `170c5ca341f35d0ad793686c3f2d7bccdca0e80679afe6f30ea5d1758b55d447` |
| [SHA256SUMS.txt](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/SHA256SUMS.txt) | 369 | `53847aca97eda53efcdfc4152f859d5fa62331f85a7784c773c8391d5cec0965` |

## 확인한 한계

Windows 11 x64 한 대에서 확인했습니다. 다른 OS, 모든 카메라·코덱·HDR 모니터 조합, 네트워크 드라이브는 보장하지 않습니다. 개인 파일을 이전하거나 사용자의 Windows 기본 앱을 바꾸는 시험은 하지 않았습니다.

코드 서명이 없어 Windows에서 게시자 경고가 표시될 수 있습니다. SHA-256은 파일의 일치 여부를 확인하는 데 쓰입니다. [배포 조건과 외부 구성 요소 고지](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/DISTRIBUTION.md)를 함께 확인하세요.
