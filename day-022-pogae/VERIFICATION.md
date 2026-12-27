# 포개 0.13.0 배포 파일과 확인 범위

[포개 전용 릴리즈](https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day022-pogae-v0.13.0)에서 설치판 또는 휴대판을 받으세요. 아래 두 파일과 [SHA256SUMS.txt](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.13.0/SHA256SUMS.txt)를 첨부했습니다. GitHub가 별도로 만드는 저장소 압축본에는 포개의 실행 파일이나 자체 소스가 들어 있지 않습니다.

| 파일 | 바이트 |
| --- | ---: |
| [Pogae-0.13.0-Setup-x64.exe](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.13.0/Pogae-0.13.0-Setup-x64.exe) | 72,177,836 |
| [Pogae-0.13.0-win-x64.zip](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.13.0/Pogae-0.13.0-win-x64.zip) | 71,230,650 |

## 받은 파일 대조

받은 폴더에서 PowerShell로 해당하는 한 줄을 실행하세요. 표시되는 Hash 값을 파일 이름에 맞춰 비교합니다. 영문 대소문자는 무시해도 됩니다.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Pogae-0.13.0-Setup-x64.exe
Get-FileHash -Algorithm SHA256 -LiteralPath .\Pogae-0.13.0-win-x64.zip
```

```text
3cb40bfe9d2a2f385634d460298aecd31a8e623daebf320948509ae3c2f77877  Pogae-0.13.0-Setup-x64.exe
c0379619467fe2393a6f660ed8e6b20cf3a6b74c0a3d1321ca298f103567aba5  Pogae-0.13.0-win-x64.zip
```

해시 목록의 `Pogae/`로 시작하는 세 항목은 휴대판 안에 있는 앱·작업자 실행 파일과 압축 엔진입니다. 파일의 값이 다르면 실행하지 마세요. 설치 파일과 앱에는 코드 서명이 없습니다.

## 확인한 동작

2026년 12월 28일 Windows 11 Pro x64 한 대에서 실행했습니다.

- **배포 파일** — 휴대판 26개 파일, 실제 설치 파일의 격리 설치·복구·제거와 설치된 파일 일치, 기존 사용자 파일 보존을 확인했습니다. 설치한 앱으로 공백과 한글이 포함된 ZIP·CBZ·7z·TAR.GZ·RAR 예제를 열었습니다.
- **압축과 해제** — AES-256 ZIP·7z, 분할, 잘못된 암호 재시도와 취소, CRC 오류, ZIP 주석, 65,537개 항목, 4 GiB + 321바이트 ZIP64를 시험했습니다. ZIP64 원본과 두 방식으로 풀어낸 결과의 SHA-256이 같았습니다.
- **호환성** — 7-Zip 26.06으로 표본 13개, Zip4j로 ZIP 표본 4개를 읽었습니다. Windows 도구가 만든 7종을 포개에서, 포개가 만든 TAR 압축 4종을 Windows bsdtar에서 읽었습니다. 7z·XZ 블록 경계와 이전 버전 판독도 확인했습니다.
- **화면과 탐색기** — 1,440장 예제 목록, 미리보기와 취소, 드래그 영역, 작업 저장, 밝은·어두운 테마를 시험했습니다. 연결 등록과 제거는 격리한 레지스트리에서 시험했습니다.

## 확인하지 않은 환경

Windows 10 실기기, 다른 PC와 실제 사용자의 기본 앱 변경, 서명·등록이 필요한 Windows 11 첫 화면 우클릭 메뉴, 서로 다른 배율의 실제 모니터 사이 이동은 확인하지 않았습니다. Windows 11에서 일반 우클릭 작업은 **더 많은 옵션 표시**에서 사용하세요.

포개는 ALZ와 EGG를 풀거나 RAR를 만들지 않습니다. 손상된 ZIP 복구는 일부 항목만 지원합니다. 원본을 별도로 보관하세요.

[설치와 사용법으로 돌아가기](README.md)
