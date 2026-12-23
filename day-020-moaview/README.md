<p align="right"><sub>AI로 작성되었습니다. 슬롭 같으면 님 말이 맞음.</sub></p>

<p align="center"><img src="media/moaview.png" alt="모아뷰 아이콘" width="72" height="72"></p>

<h1 align="center">모아뷰 · MoaView</h1>

<p align="center">사진도 영상도, 한 창에서.<br>네 칸까지 나눠 봐요.</p>

<p align="center">
  <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day020-moaview-v0.8.1"><img alt="버전 0.8.1" src="https://img.shields.io/badge/version-0.8.1-196b58"></a>
  <img alt="Windows 11 x64" src="https://img.shields.io/badge/Windows_11-x64-245888">
  <img alt="설치판과 포터블" src="https://img.shields.io/badge/%EC%84%A4%EC%B9%98%ED%8C%90-%ED%8F%AC%ED%84%B0%EB%B8%94-343a40">
  <a href="https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/DISTRIBUTION.md"><img alt="소스 공개 · 배포 조건 확인" src="https://img.shields.io/badge/%EC%86%8C%EC%8A%A4_%EA%B3%B5%EA%B0%9C-%EB%B0%B0%ED%8F%AC_%EC%A1%B0%EA%B1%B4_%ED%99%95%EC%9D%B8-67552b"></a>
</p>

<p align="center"><b><a href="https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-Setup-x64.exe">설치판 받기 →</a></b> · <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-win-x64.zip">포터블 ZIP</a> · <a href="https://github.com/hssum9409/daily_odd_builds-public/releases/tag/day020-moaview-v0.8.1">전체 파일</a></p>

![모아뷰로 특갤 캐릭터들의 고양이 짤을 한 창에 펼쳐 보는 그림](media/hero.webp)

*분할 보기를 설명하는 AI 팬아트입니다. [실제 0.8.1 화면과 출처](ARTWORK.md)도 확인할 수 있습니다.*

**폴더에서 사진 한 장을 열면 같은 폴더에 있는 사진과 동영상을 방향키로 이어서 봅니다.**

어제 저장한 고양이 짤 하나 찾는데 지피쨩은 핵심을 찔렀다고 하고, 클로쨩은 자러 가고, 잼쨩은 자기가 그려 왔습니다. 그록쨩, 넌 왜 진짜 고양이를 들고 와.

그냥 제가 찾겠습니다. `Ctrl+4`로 폴더 네 개를 한꺼번에 엽니다. 찾던 게 사진이었는지 GIF였는지, 3초짜리 영상이었는지 기억할 필요도 없습니다.

[Daily Odd Builds · Day 020](https://daily-odd-builds-portal.web.app/detail?id=day-2026-10-31) · Windows 11 x64 · 포털 기록일 2026-10-31 · [모아뷰 0.8.1 실제 공개일 2026-12-24](https://github.com/hssum9409/MoaView/releases/tag/v0.8.1)

## 빠른 시작

1. [설치판](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-Setup-x64.exe)을 받아 실행합니다. 잠깐 써 보려면 [포터블 ZIP](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-win-x64.zip)을 쓰기 가능한 새 폴더에 **전부 풀고** `MoaView.exe`를 실행하세요. 두 버전 모두 .NET을 포함합니다.
2. 사진이나 폴더를 창에 끌어 놓으세요. `←`와 `→`로 한 장씩 넘기고, `0`으로 화면에 맞추고, `1`로 원본 크기를 봅니다.
3. `Ctrl+Shift+O`로 폴더를 여러 개 골라 보세요. `Ctrl+4`를 누르면 네 칸으로 나뉩니다. 한 화면으로 돌아오려면 `Esc`를 누르세요.

**설치 파일과 앱에는 코드 서명이 없습니다.** Windows에서 게시자 경고가 뜰 수 있습니다. 실행하기 전에 [SHA-256 목록](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/SHA256SUMS.txt)에서 파일 이름과 해시를 확인하세요.

<details>
<summary>파일 확인 방법과 샘플 41개</summary>

다운로드한 폴더에서 PowerShell을 열고 받은 파일에 해당하는 명령을 실행합니다. 결과의 `Hash`와 목록에서 같은 파일 이름 앞에 적힌 값을 비교하세요. 일치하지 않으면 실행하지 마세요.

```powershell
Get-FileHash .\MoaView-0.8.1-Setup-x64.exe -Algorithm SHA256
Get-FileHash .\MoaView-0.8.1-win-x64.zip -Algorithm SHA256
```

[샘플 ZIP](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-samples.zip)에는 예제 미디어 41개와 안내서가 들어 있습니다. 설치는 필요 없습니다. 압축을 푼 뒤 모아뷰로 열어 보세요.

</details>

## 뭘 해 볼까요?

| 하고 싶은 일 | 조작 |
|---|---|
| 폴더별로 순서대로 넘기기 | `Ctrl+G`에서 폴더 순서·정렬 설정, `Ctrl+←` / `Ctrl+→`로 폴더 이동 |
| 두 장에서 네 장까지 비교 | `Ctrl+B`로 비교하거나 `Ctrl+2` / `Ctrl+3` / `Ctrl+4`로 배치 선택 |
| 다음 사진을 운에 맡기기 | `S`로 무작위 사진 한 장 보기 |
| 슬라이드쇼에 음악 넣기 | `Ctrl+M`으로 배경음악 선택, `F2`에서 간격·무작위 순서 설정, `F5`로 시작·중지 |
| 영상과 GIF를 한 프레임씩 보기 | `,` 이전 · `.` 다음 · `[` 느리게 · `]` 빠르게 |
| 마음에 드는 사진만 고르기 | `F` 즐겨찾기, `Shift+1~5` 별점, `P` 보류, `Ctrl+I` 필터 |
| 압축 사진첩 보기 | 일반 ZIP·CBZ를 한 장씩 보거나 세로로 이어 보기. 암호·ZIP64 제외 |

## 세로 사진은 두 칸을 합쳐서

![오른쪽 위와 아래 칸을 하나로 합쳐 세로로 넓게 보는 순서](media/merge.webp)

*병합 전후를 그린 설명 이미지입니다.*

잼쨩이 그린 고양이를 좀 더 자세히 보려면 오른쪽 위 칸을 먼저 선택하세요. 오른쪽 두 칸 사이의 가로선 가운데에 마우스를 올려 **병합**을 누릅니다. 버튼 바깥의 선을 끌면 크기가 바뀝니다. 합친 칸을 우클릭하고 **분리**를 고르면 가려졌던 사진도 돌아옵니다.

![실제 모아뷰에서 왼쪽에 지피쨩과 클로쨩, 오른쪽에 고양이 그림을 든 잼쨩을 크게 띄운 모습](media/split-three.webp)

*실제 Windows용 모아뷰 0.8.1의 분할 화면입니다. 화면 안의 짤은 시연용으로 만든 AI 팬아트입니다.*

<details>
<summary>병합하기 전의 실제 네 칸 보기</summary>

![지피쨩과 잼쨩, 클로쨩과 그록쨩의 짤을 네 폴더에서 한 장씩 연 실제 화면](media/split-four.webp)

**직접 열어 볼 짤 네 장**

[지피쨩](https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/day020-moaview-v0.8.1/day-020-moaview/media/gpt.webp) · [잼쨩](https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/day020-moaview-v0.8.1/day-020-moaview/media/gemini.webp) · [클로쨩](https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/day020-moaview-v0.8.1/day-020-moaview/media/claude.webp) · [그록쨩](https://raw.githubusercontent.com/hssum9409/daily_odd_builds-public/day020-moaview-v0.8.1/day-020-moaview/media/grok.webp)

각각 다른 폴더에 저장한 뒤 위 순서대로 열면 같은 배치를 만들 수 있습니다. 이 네 장은 샘플 ZIP과 별도로 올렸습니다.

민트색 테두리가 선택한 칸입니다. `Tab`으로 칸을 옮기거나 마우스를 올려 해당 칸만 조작할 수 있습니다. 영상이 있는 칸을 **고정**하고 `F5`를 누르면 나머지 칸에서만 슬라이드쇼가 돌아갑니다.

</details>

## 방금 그 장면, 한 프레임 뒤로

![번호 영상의 49번째 프레임에서 멈춘 실제 모아뷰 재생 화면](media/frame-step.png)

[샘플 ZIP](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-samples.zip)의 **02 프레임 이동** 폴더에서 번호 영상을 열고 쉼표와 마침표를 눌러 보세요. 화면의 숫자로 몇 번째 프레임인지 볼 수 있습니다. 영상과 GIF는 기본으로 반복 재생합니다.

### 어떤 파일을 열 수 있나요?

- JPEG, PNG, WebP, AVIF, GIF, APNG와 카메라 RAW 등을 지원합니다. RAW는 카메라와 파일에 따라 내장 미리보기 또는 직접 현상으로 엽니다.
- 기본 동영상·음악 재생과 HEIC는 Windows에 설치된 코덱에 따라 달라집니다.
- 추가 코덱, 외부 자막, 정밀 프레임 이동, HEIC의 투명도·색상·HDR 처리가 필요하면 설치 마법사에서 **미디어 확장 설치**를 선택하거나 **F2 → 미디어 구성 요소**를 여세요. 동의하면 NuGet.org와 GitHub에서 약 227MB를 받습니다. 설치 후 앱을 다시 여세요.

<details>
<summary>기존 포터블 설정 가져오기, 업데이트, 제거</summary>

![미디어 구성 요소와 업데이트 확인 항목이 표시된 실제 0.8.1 포터블 설정](media/settings.png)

- 기존 모아뷰 창을 모두 닫고 첫 설치에서 찾은 포터블 폴더를 선택하세요. 목록에 없으면 **찾아보기**를 사용합니다. 설정과 보관함, 호환되는 미디어 확장을 복사하고 기존 모아뷰 연결을 이어받습니다. 다음 화면에서는 추가로 등록할 항목만 고르세요. Windows 기본 앱 선택이 필요할 수 있습니다.
- 설치판은 **F2 → 모아뷰 업데이트 → 버전 확인**을 사용합니다. 하루 한 번 자동 확인은 선택 사항입니다. 기존 [모아뷰 전용 릴리즈](https://github.com/hssum9409/MoaView/releases)에서 설치 파일을 받고 검증합니다. 포터블은 새 ZIP을 풀고 앱을 종료한 상태에서 이전 `Data` 폴더를 옮기세요.
- 설치판은 Windows의 **설정 → 앱 → 설치된 앱**에서 제거합니다. 개인 설정과 보관함, 미디어 확장은 남습니다. 포터블은 보관할 데이터를 먼저 백업하고 프로그램 폴더를 정리하세요.

</details>

## 내 파일과 공개 범위

사진과 영상은 PC에서 엽니다. 업데이트 확인과 미디어 확장 다운로드 때 사진이나 영상을 전송하지 않습니다. 설치판은 `%LOCALAPPDATA%\MoaView`, 포터블은 실행 파일 옆 `Data`에 설정과 보관함을 저장합니다. **F2 → 데이터 폴더 열기**에서 위치를 확인할 수 있습니다.

[0.8.1 소스 ZIP](https://github.com/hssum9409/daily_odd_builds-public/releases/download/day020-moaview-v0.8.1/MoaView-0.8.1-source.zip) · [기존 소스와 빌드 방법](https://github.com/hssum9409/MoaView/tree/v0.8.1) · [배포 조건 및 라이브러리 교체 안내](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/DISTRIBUTION.md)

모아뷰 자체 코드와 샘플에는 별도의 오픈소스 라이선스를 부여하지 않았습니다. 외부 구성 요소는 각각의 라이선스를 따릅니다. 앱의 `licenses` 폴더에서 고지문과 대응 소스를 확인하세요.

<details>
<summary>공유용 카드와 이미지 제작 기록</summary>

![고양이 짤과 특갤 캐릭터가 등장하는 모아뷰 공유 카드](media/promotion.webp)

[팬아트 출처와 실제 화면 구분](ARTWORK.md)에서 그림의 출처와 제작 방법을 확인할 수 있습니다.

</details>

[상세 사용법](https://github.com/hssum9409/MoaView/blob/v0.8.1/README.md) · [성능 측정](https://github.com/hssum9409/MoaView/blob/v0.8.1/docs/PERFORMANCE.md) · [검증 범위](VERIFICATION.md) · [제작 토큰](TOKEN-USAGE.md)

## 만든놈

### [hssum9409](https://github.com/hssum9409)

[모아뷰에 버그 제보하기](https://github.com/hssum9409/MoaView/issues) · [다른 잡동사니 구경하기](https://daily-odd-builds-portal.web.app/)

버전, 설치판·포터블 여부, 파일 형식과 문제가 생긴 순서를 적어 주세요. 개인 사진과 사용자 이름이 들어간 경로는 공개 글에서 가려 주세요.
