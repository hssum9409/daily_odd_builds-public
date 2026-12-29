<p align="right"><sub>AI로 작성되었습니다. 슬롭 같으면 님 말이 맞음.</sub></p>

<p align="center">
  <img src="media/icon.png" width="80" alt="지퍼가 달린 포개 아이콘">
</p>

<h1 align="center">포개 · Pogae</h1>

<p align="center">
  보낼 땐 하나로 압축하고,<br>
  풀 땐 통째로, 아니면 딱 한 장만.
</p>

<p align="center">
  <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day022-pogae-v0.17.0"><img alt="버전 0.17.0" src="https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/main/day-022-pogae/media/badge/version-0.17.0-teal.svg"></a>
  <img alt="Windows 10 1809 이상 및 11 x64용" src="https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/main/day-022-pogae/media/badge/windows-x64.svg">
  <img alt="자체 소스 비공개" src="https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/main/day-022-pogae/media/badge/source-private.svg">
</p>

<p align="center"><b><a href="https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/Pogae-0.17.0-Setup-x64.exe">설치판 받기 →</a></b> · <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/Pogae-0.17.0-win-x64.zip">휴대판 ZIP</a> · <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/SHA256SUMS.txt">SHA-256</a></p>

![포개 — 초록색 표지의 노란 지퍼가 열리며 포개져 있던 여행 사진과 문서가 펼쳐집니다](media/hero-compress-extract.webp)

**포개는 Windows용 압축 프로그램입니다.**

여행 사진 폴더와 경비 정산표를 `여행.zip` 하나로 묶어 보내세요. 받은 사람은 사진까지 한꺼번에 풀어도 되고, 정산표만 골라 꺼내도 됩니다.

Daily Odd Builds Day 022 · 2026-11-02 기록 · Windows x64 · 한국어

## 빠른 시작

1. [설치판](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/Pogae-0.17.0-Setup-x64.exe)을 실행합니다. 현재 사용자용이며 별도 .NET 설치가 필요 없습니다. **파일 연결**은 건너뛰어도 됩니다.
2. **새로 압축**(`Ctrl+N`)에서 파일과 폴더를 추가합니다. ZIP, 7z, RAR 등에서 형식을 고르고 저장 위치를 확인한 뒤 **압축 시작**을 누르세요.
3. 받은 압축 파일은 `Ctrl+O`로 열고 **압축 풀기**(`Ctrl+E`)를 누르세요. 선택한 항목이 있으면 그 항목만, 없으면 전체를 풉니다. **미리보기**에서 저장 위치와 같은 이름의 파일을 확인하고 **풀기 시작**을 누르세요.

**설치 파일과 앱은 코드 서명이 없습니다.** 내려받은 파일의 SHA-256을 [대조표](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/SHA256SUMS.txt)에서 같은 이름의 값과 비교하세요. [검증 방법과 시험 환경](VERIFICATION.md)을 함께 적었습니다.

<details>
<summary>휴대판, 파일 연결과 제거 방법</summary>

- [휴대판 ZIP](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day022-pogae-v0.17.0/Pogae-0.17.0-win-x64.zip) 전체를 **새 로컬 폴더**에 풀고 `Pogae.exe`를 실행하세요. 실행 파일과 DLL, `Licenses` 폴더를 함께 둡니다. 설치판 폴더와 섞지 마세요. 두 버전은 같은 사용자의 설정을 공유합니다.
- 설치 중 **ZIP · 7Z · RAR 추가**를 누르거나 ALZ·EGG를 포함한 56개 확장자 중 원하는 항목만 고릅니다. ‘연결 프로그램’에 포개가 추가됩니다. 두 번 클릭했을 때 열릴 앱은 **Windows 기본 앱 설정**에서 직접 선택하세요.
- 포개 설정에서 기본 앱으로 지정되지 않은 형식만 보거나, 어느 위치의 포개가 연결됐는지 확인할 수 있습니다. 휴대판을 옮기기 전에는 그 위치에서 등록한 연결과 탐색기 메뉴를 해제하세요.
- 설치판은 포개를 닫고 Windows 설정의 **앱 → 설치된 앱**에서 제거합니다. 개인 설정과 사용자의 압축 자료는 남습니다.

</details>

## 자주 쓰는 일

| 하고 싶은 일 | 이렇게 해 보세요 |
| --- | --- |
| 여러 파일을 한 번에 보내기 | `Ctrl+N`에서 파일과 폴더를 모아 ZIP·7z·RAR 등으로 압축합니다. |
| 예전에 받아 둔 ALZ·EGG 열기 | `Ctrl+O`로 열고 원하는 항목을 골라 `Ctrl+E`로 꺼냅니다. |
| 같은 폴더를 날짜별로 백업하기 | **작업 → 날짜별 백업**을 사용하거나 파일 이름 규칙에 날짜·시간·일련번호를 넣습니다. |
| 압축 파일 여러 개를 따로 풀기 | **여러 파일 풀기**에서 순서를 정합니다. 실패한 작업만 다시 시도할 수 있습니다. |
| 파일이 제대로 왔는지 확인하기 | `Ctrl+T`로 읽기 오류를 검사합니다. `Ctrl+H`로 여러 파일을 받은 검사 목록과 대조합니다. |
| 손상된 ZIP에서 꺼낼 수 있는 파일 찾기 | 시작 화면의 **ZIP 복구**로 검사를 통과한 비암호화 Store·Deflate 항목을 새 ZIP에 담습니다. |

## 예전 ZIP을 열었더니 한글이 깨져요

ZIP과 ALZ를 열면 포개가 파일명에 맞는 인코딩을 자동으로 찾습니다. 그래도 이름이 낯설다면 오른쪽 아래 **인코딩 비교**를 눌러 보세요.

![참석 명단과 모임 안내문을 한국어 949 등 여러 방식으로 읽어 비교하는 화면](media/encoding-017.png)

1. **자동 찾기 후보**에서 자주 받는 파일에 맞춰 여러 개를 체크하세요. 기본 8개를 그대로 쓰거나, **동아시아**를 눌러 일본어 EUC-JP와 중국어 GB18030도 한꺼번에 고를 수 있습니다.
2. ‘참석 명단.txt’처럼 이름이 제대로 보이는 행을 고르고 **다시 열기**를 누르세요. 원본은 그대로입니다.
3. 압축 파일이 열리지 않는다면 **설정 → ZIP·ALZ 파일명 인코딩**에서 먼저 지정하세요. 텍스트 미리보기에서도 인코딩을 바꿀 수 있습니다.

<details>
<summary>자동으로 찾을 수 있는 인코딩 18가지 보기</summary>

![UTF-8과 한국어, 일본어, 중국어 인코딩 7개가 선택된 자동 찾기 후보 창](media/candidate-set-017.png)

파일에 명시된 유니코드 정보가 우선합니다. 짧은 이름이나 여러 인코딩이 섞인 파일은 자동으로 구분하기 어렵습니다. 자동 찾기를 쓸 때는 후보를 하나 이상 선택하세요.

</details>

## 같은 이름의 파일, 바뀐 것만 남기기

사진과 문서를 한 번 풀었는데 수정본이 또 왔습니다. **압축 풀기 → 미리보기**에서 **SHA-256으로 내용 대조**를 누르세요. 크기가 같아도 내용이 달라진 파일을 구분합니다.

![참석 명단은 건너뛰고 내용이 달라진 안내문과 준비물은 새 이름으로 저장할 준비가 된 화면](media/compare-files-017.png)

**동일한 파일 모두 건너뛰기**를 누르고, 바뀐 파일은 새 이름으로 저장하거나 기존 파일을 바꾸세요. 여러 줄을 골라 한 번에 지정해도 됩니다. 작업 공간에는 건너뛸 항목까지 임시로 풀 때 쓸 공간이 포함됩니다.

<details>
<summary>한꺼번에 풀다가 암호를 모르는 파일이 나왔다면</summary>

**여러 파일 풀기**에서 순서를 정하고 **암호가 필요한 파일은 건너뛰고 결과에서 다시 입력**을 켜세요. 나머지를 먼저 풀고 결과 창에서 **암호만 다시**를 누르면 됩니다. 빠진 조각은 한 폴더에 모은 뒤 해당 행만 선택해 다시 시도하세요.

![완료·실패·취소·미실행으로 구분한 결과와 암호만 다시 버튼](media/results-017.png)

`Ctrl+J`로 이번 실행의 기록을 봅니다. 필요한 결과는 창을 닫기 전에 TXT나 CSV로 저장하세요. 암호는 기록에 남기지 않습니다.

</details>

## 같은 파일을 끌어도 할 일이 다르니까

![압축 파일을 열어 둔 창에 파일을 끌어놓을 때 열기, 현재 파일에 추가, 새 압축을 나눠 보여 주는 화면](media/drop.png)

열어 둔 ZIP에 문서 한 장을 빠뜨렸다면 **현재 파일에 추가**에 놓으세요. 바뀐 결과는 사본으로 저장합니다. 새 묶음을 만들 땐 **새 압축**으로 끌어 놓습니다. 끌어온 내용에 따라 가능한 작업이 달라집니다.

![빠른 압축과 메일 첨부용 분할 등 여섯 작업을 관리하는 화면](media/presets.png)

메일로 보낼 ZIP처럼 자주 쓰는 설정을 최대 12개까지 저장합니다. **작업** 메뉴에서 쓰거나 탐색기 우클릭 메뉴를 선택해 연결하세요. Windows 11에서는 **더 많은 옵션 표시**에 나옵니다. 암호는 작업에 저장하지 않고 실행할 때 입력합니다.

<details>
<summary>임시 파일과 개발 폴더를 빼고 압축하려면</summary>

**새로 압축 → 제외 규칙 설정**에서 개발 폴더, 문서 임시 파일, 사진 폴더 관리 파일 중 뺄 것을 고릅니다. `*.log`, `cache/`처럼 한 줄에 하나씩 직접 적어도 됩니다.

![개발 폴더와 임시 파일을 선택하고 로그 파일 제외 규칙을 입력한 모습](media/filters-017.png)

기본값은 모두 포함입니다. **제외 목록 검토**로 빠지는 이름과 크기를 보고 압축하세요. 원본은 지우지 않습니다. 폴더별 `.gitignore`는 일부 규칙을 지원하며 Git 추적 여부는 확인하지 않습니다.

</details>

## 메일 한 통에 다 안 들어갈 때

![메일 25 MB, 표준 ZIP 분할과 SHA256SUMS.txt 함께 저장을 고른 새로 압축 창](media/mail-017.png)

**분할 크기 → 메일 25 MB**는 조각당 25,000,000바이트입니다. 10 MB나 직접 지정한 크기로도 나눌 수 있습니다. 메일 한 통의 총 첨부 한도도 확인하세요. 압축을 마치면 전체 크기를 확인하고 **조각 모두 복사**로 한꺼번에 옮길 수 있습니다.

`.z01` 방식이면 마지막 `.zip`, `.zip.001`과 `.7z.001` 방식이면 첫 조각을 여세요. 중간 번호가 빠졌다면 해당 조각을 더 받으세요. 끝 번호가 기록되지 않는 형식은 마지막 조각이 없는지 판단하기 어렵습니다.

## 받는 사람에게 맞춰 묶기

![문서와 사진을 ZIP이나 7z로 묶고 자물쇠로 잠그는 그림](media/features.webp)

ZIP과 7z에 암호를 걸면 AES-256으로 암호화합니다. ZIP에서는 파일 이름이 보이며 새 암호는 출력 가능한 ASCII 문자로 제한됩니다. **한글 암호나 파일명 보호가 필요하면 7z**를 고르고, 파일 이름을 가리려면 **파일명도 암호화**를 켜세요.

**“RAR로 보내 주세요.”** 이럴 땐 **새로 압축 → 형식 → RAR**을 고르세요. 포개는 RAR5 파일을 만들고 내용을 검사한 뒤 저장합니다. 암호를 걸거나 여러 조각으로 나누려면 ZIP 또는 7z를 선택하세요.

<p align="center">
  <img src="media/create-rar-017.png" width="612" alt="제주 여행 사진 두 장과 일정표를 제주 여행.rar로 묶는 새로 압축 창. RAR 형식에서는 암호와 분할이 꺼집니다.">
</p>

TAR, TAR.GZ, TAR.XZ, TAR.BZ2, TAR.ZST 등으로도 묶을 수 있습니다. 구형 RAR, CAB, ISO, WIM, CPIO, CBZ 등도 읽습니다. 압축 방식과 내부 구조에 따라 열리지 않는 파일이 있습니다.

압축 방식과 입력 크기에 맞춰 여러 코어를 씁니다. ZIP, GZ, TAR.GZ 등은 새 압축 창에서 최대 스레드 수를 조절할 수 있습니다.

## 오래된 ALZ, 여러 조각으로 나뉜 EGG 열기

받아 둔 `.alz`나 `.egg` 파일을 포개로 열면 폴더 안을 살펴보고 필요한 파일만 꺼낼 수 있습니다. 탐색기의 **연결 프로그램**에도 두 형식을 등록할 수 있습니다.

- **ALZ**는 암호가 없는 단일 파일 중 무압축·Deflate 방식을 지원합니다. 한글 이름이 깨지면 **인코딩 비교**에서 한국어(949) 행을 확인하세요.
- **분할 EGG**는 `.vol1.egg`, `.vol2.egg` 등 모든 조각을 같은 폴더에 모으세요. 솔리드 EGG는 파일 하나를 꺼낼 때도 전체 데이터를 읽고 검사합니다.
- **암호가 걸린 EGG**는 항목을 열 때 암호를 입력하세요. 파일명이 암호화됐거나 암호화된 항목이 여러 블록에 걸친 경우, 암호화된 솔리드 EGG는 지원하지 않습니다.

<details>
<summary>ALZ와 EGG를 연결 프로그램에 추가하기</summary>

**파일 연결**에서 **일반 압축·분할 파일** 아래의 ALZ와 EGG를 선택하고 **적용**을 누르세요. 두 번 클릭해서 열 앱은 **Windows 기본 앱 설정**에서 지정합니다.

![일반 압축·분할 파일 그룹에 ALZ와 EGG가 있는 포개 파일 연결 창](media/associations-014.png)

</details>

<details>
<summary>주고받은 파일의 SHA-256, CRC32와 ZIP 주석</summary>

- 새로 압축할 때 **SHA256SUMS.txt 함께 저장**을 켜면 완성된 파일이나 조각마다 검사값이 한 줄씩 기록됩니다.
- `Ctrl+H`로 여러 파일과 검사 목록을 대조합니다. 파일 하나는 64자리 값만 붙여 넣어도 됩니다. 압축 안의 파일을 선택한 뒤 `Ctrl+H`를 누르면 별도 폴더에 풀지 않고 계산합니다.
- `Ctrl+I`로 항목에 기록된 CRC32, 분할 조각 목록과 합계를 확인합니다. 여기서 계산하는 SHA-256은 표시된 파일 하나의 값입니다. 여러 조각은 **SHA-256 대조·저장**을 누르세요.
- ZIP 주석을 바꾸면 사본을 만듭니다. **암호를 걸어도 주석은 공개됩니다.** 다음 ZIP에 같은 주석을 쓰면 PC에 평문으로 저장되므로 비밀은 적지 마세요.

![여러 파일을 추가하고 SHA-256 목록을 열거나 붙여 넣는 화면](media/hash-list-017.png)

</details>

## 사진 한 장 찾으려고 천 장을 다 풀어야 하나요?

<picture>
  <source media="(min-width: 720px)" srcset="https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/main/day-022-pogae/media/promotion.webp">
  <img src="media/hero.webp" alt="포개에서 압축을 풀기 전에 사진과 문서를 살펴보는 모습을 그린 돋보기 일러스트">
</picture>

단체 사진을 받았습니다. 파일 이름은 `IMG_0123`부터 `IMG_1122`까지. 눈 안 감고 나온 사진이 분명 한 장 있었는데요.

포개에서 ZIP을 열고 **썸네일**로 바꿉니다. 그럴듯한 사진에 스페이스바를 누르고 방향키로 넘기다가, 딱 한 장 건졌으면 **이 파일 풀기**를 누르면 됩니다. 파일명이 기억나면 `Ctrl+F`로 폴더 안까지 검색하세요.

![어두운 테마에서 ZIP 안의 색상 견본 1,440장을 썸네일로 펼친 포개 화면](media/thumbnails-dark.png)

목록, 아이콘, 썸네일 중 하나를 고릅니다. 보이는 이미지부터 읽습니다. 사진이 많은 폴더에서만 썸네일 전환을 제안하도록 설정할 수도 있습니다. 화면은 Windows 테마를 따르거나 밝게·어둡게 고정할 수 있습니다.

내장 뷰어에서 사진과 PDF는 방향키로 넘기고 `Ctrl+휠`로 확대합니다. `R`로 회전하고 `F11`로 전체 화면을 엽니다. 텍스트, 정적인 SVG 일부, HWPX·DOCX·XLSX·PPTX의 본문도 확인할 수 있습니다.

<details>
<summary>미리보기에서 아이콘만 보인다면</summary>

썸네일은 잠긴 항목의 암호를 자동으로 묻지 않습니다. 파일을 골라 직접 열어 보세요. 일부 이미지에는 Windows용 코덱이 필요합니다. 사진·PDF·문서 미리보기는 항목당 24 MiB, 일반 텍스트는 2 MiB, 정적 SVG는 1 MiB까지입니다. SVG의 외부 리소스와 스크립트는 차단합니다. 오피스 문서는 문단과 표 등의 텍스트를 보여 줍니다.

</details>

## 내 파일과 설정

압축과 미리보기는 PC에서 처리합니다. 설정은 현재 사용자의 `%LOCALAPPDATA%\Pogae` 아래에 저장됩니다. 작업 기록은 앱을 닫으면 사라집니다. **보안 검사**를 선택하고 확인하면 임시 폴더에 풀어 Microsoft Defender를 호출합니다. 이때 PC의 Defender 정책과 클라우드 설정이 적용됩니다.

기본 해제 한도는 32 GiB와 항목 20만 개입니다. 임시 공간을 더 쓸 수 있습니다. **설정 → 메모리·쓰기 한도와 장시간 작업**에서 메모리와 누적 쓰기를 제한하거나 **저사양 추천값**을 적용하세요. 누적 쓰기는 임시 파일을 포함하며 확인하는 사이에 한도를 넘을 수 있습니다.

편집·복구한 파일은 열어서 결과를 확인한 뒤 원본을 정리하세요. 손상된 모든 내용을 복원할 수는 없습니다.

## 지원 범위와 배포 자료

Windows 10 1809 이상 및 Windows 11 x64용입니다. Windows 11 Pro x64 한 대에서 같은 앱 파일을 담은 시험용 설치판으로 설치·실행·제거를 확인했습니다. Windows 10 실기기, 실제 사용자의 기본 앱 전환, Windows 11 첫 화면의 우클릭 메뉴는 검증하지 않았습니다.

포개의 자체 소스와 개발 이력은 비공개입니다. ALZ·EGG를 풀 때는 EggDotNet을, RAR5를 만들 때는 OpenRAR을 사용합니다. 외부 구성 요소는 각각의 라이선스를 따릅니다. 변경한 7-Zip의 소스와 재빌드 자료는 배포본 안의 `Licenses/7-Zip`에 있습니다. 자세한 내용은 함께 제공하는 `THIRD-PARTY.md`를 참고하세요.

[전체 다운로드](https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day022-pogae-v0.17.0) · [검증 범위와 파일 해시](VERIFICATION.md) · [제작 토큰](TOKEN-USAGE.md)

## 만든놈

### [hssum9409](https://github.com/hssum9409)

[포개 버그 제보하기](https://github.com/hssum9409/daily_odd_builds-public/issues) · [다른 잡동사니 구경하기](https://daily-odd-builds-portal.web.app/)

버전, 설치판·휴대판 여부, 압축 형식과 재현 순서를 알려 주세요. 공개 이슈에 암호, 개인 파일이나 사용자 이름이 보이는 경로를 올리지 마세요.
