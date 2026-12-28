# 포개 0.14.0 배포 파일과 확인 범위

[포개 전용 릴리즈](https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day022-pogae-v0.14.0)에서 설치판 또는 휴대판을 받으세요. 아래 두 파일과 [SHA256SUMS.txt](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.14.0/SHA256SUMS.txt)를 첨부했습니다. GitHub가 별도로 만드는 저장소 압축본에는 포개의 실행 파일이나 자체 소스가 들어 있지 않습니다.

| 파일 | 바이트 |
| --- | ---: |
| [Pogae-0.14.0-Setup-x64.exe](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.14.0/Pogae-0.14.0-Setup-x64.exe) | 72,838,418 |
| [Pogae-0.14.0-win-x64.zip](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.14.0/Pogae-0.14.0-win-x64.zip) | 72,024,346 |

## 받은 파일 대조

받은 폴더에서 PowerShell로 해당하는 한 줄을 실행하세요. 표시되는 Hash 값을 파일 이름에 맞춰 비교합니다. 영문 대소문자는 무시해도 됩니다.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Pogae-0.14.0-Setup-x64.exe
Get-FileHash -Algorithm SHA256 -LiteralPath .\Pogae-0.14.0-win-x64.zip
```

```text
dd77abbf77f95cb2f087ecfb45274c330a7b8ed9dd5d1a3bcd001d25cd199c18  Pogae-0.14.0-Setup-x64.exe
3965871fbf865104b0b53bad6bcc2a4969eeb0117472b32528b6ca76787c8733  Pogae-0.14.0-win-x64.zip
```

해시 목록의 `Pogae/`로 시작하는 네 항목은 휴대판 안의 앱과 작업 프로세스, `7z.dll`과 `openrar.dll`입니다. 파일의 값이 다르면 실행하지 마세요. 설치 파일과 앱에는 코드 서명이 없습니다.

## 확인한 동작

2026년 12월 29일 Windows 11 Pro x64 한 대에서 실행했습니다.

- **배포 파일** — 휴대판 33개 파일, 실제 설치 파일의 격리 설치·복구·제거와 설치된 파일 일치, 기존 사용자 파일 보존을 확인했습니다. 설치한 앱으로 공백과 한글이 포함된 ZIP·CBZ·7z·TAR.GZ·RAR·RAR5·ALZ·EGG 예제를 열었습니다.
- **압축과 해제** — AES-256 ZIP·7z, 분할, 잘못된 암호 재시도와 취소, CRC 오류, ZIP 주석, 65,537개 항목, 4 GiB + 321바이트 ZIP64를 시험했습니다. ZIP64 원본과 두 방식으로 풀어낸 결과의 SHA-256이 같았습니다.
- **ALZ·EGG** — 외부 표본 35건에서 목록 열기, 무결성 검사와 해제를 확인했습니다. 분할 파일의 첫 조각과 두 번째 조각을 각각 여는 시험이 포함됩니다. 원본 SHA-256이 공개된 54건은 모두 일치했습니다. 별도 표본으로 경로 이탈, 누락된 조각, 잘못된 암호와 손상된 블록도 검사했습니다.
- **RAR5** — 압축 수준 5가지와 영문·한글·이모지 경로를 조합한 15건을 공식 UnRAR 7.30과 7-Zip 26.06에서 각각 풀었습니다. 폴더 구조와 파일별 SHA-256이 모두 일치했습니다. 이 PC의 Windows tar 3.8.9는 이모지가 든 경로를 건너뛰었습니다. 그런 파일은 포개나 7-Zip으로 풀어 주세요.
- **호환성** — 7-Zip 26.06으로 표본 14개, Zip4j로 ZIP 표본 4개를 읽었습니다. Windows 도구가 만든 7종을 포개에서, 포개가 만든 TAR 압축 4종을 Windows bsdtar에서 읽었습니다. 7z·XZ 블록 경계와 작업 취소도 확인했습니다.
- **화면과 탐색기** — 1,440장 예제 목록, 미리보기와 취소, 드래그 영역, 작업 저장, 밝은·어두운 테마를 시험했습니다. 56개 확장자의 연결과 해제는 격리한 레지스트리에서 시험했습니다.

## 확인하지 않은 환경

Windows 10 실기기, 다른 PC와 실제 사용자의 기본 앱 변경, 서명·등록이 필요한 Windows 11 첫 화면 우클릭 메뉴, 서로 다른 배율의 실제 모니터 사이 이동은 확인하지 않았습니다. Windows 11에서 일반 우클릭 작업은 **더 많은 옵션 표시**에서 사용하세요.

ALZ는 암호가 없는 단일 파일의 무압축·Deflate 방식에 한합니다. 일부 암호화 EGG는 열리지 않습니다. RAR 생성 시 암호·분할은 지원하지 않습니다. 손상된 ZIP 복구는 일부 항목만 지원합니다. 원본을 별도로 보관하세요.

[설치와 사용법으로 돌아가기](README.md)
