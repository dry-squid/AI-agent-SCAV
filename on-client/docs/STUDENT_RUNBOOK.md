# 학생용 실행 설명서와 시스템 구성도

- 대상 앱: 케셰브 학생용 로컬 보안 Agent
- 확인 기준: 저장소 `main`의 `on-client/` 디렉터리
- 프로젝트 버전: `on-client/package.json`의 `0.2.21`
- 작성 기준일: 2026-12-22

이 문서는 현재 저장소의 실행 스크립트, `package.json`, `src/server.mjs`, `public/`, `student/` 및 설정 예시를 기준으로 작성했습니다. 실제 PC의 설치 버전이나 운영기관 계정·서버 연결을 확인한 것으로 간주하지 않습니다.

## 1. 목적과 기능

케셰브는 학생 PC에서 실행하는 로컬 웹 보안 Agent 실습 앱입니다. 브라우저에서 로그인·기기·세션 상태, 업무 앱 접근 판정, 보안 기록과 XDR 이벤트, AI 연결·사건 설명, 조치 상태, 공개 패키지 취약점 조회 결과를 확인합니다.

주요 영역은 다음과 같습니다.

| 영역 | 하는 일 | 구분 |
| --- | --- | --- |
| 보호 현황 | 사용자·기기·세션 상태, 알림, 진단 정보 표시 | 제공 화면과 학생 표시가 별도 존재 |
| 업무 앱 | 앱 목록과 서버가 돌려준 접근 판정 표시 | 판정은 제공 서버와 연결 엔진 담당 |
| 보안 기록 | 본인 범위 기록과 XDR 이벤트 표시 | 실제 데이터 유무는 연결 상태와 권한에 따름 |
| AI 연결·설명 | AI 연결 상태를 점검하고 선택한 사건의 설명을 요청·표시 | AI 설명은 참고 정보이며 보안 판정을 대체하지 않음 |
| 조치 | 제공 화면에서 조치를 준비하고 사람 확인을 거쳐 원천 결과를 조회 | 학생의 `renderAction`은 상태 표시만 담당 |
| 패키지 취약점 | 프로젝트 잠금 파일의 승인된 공개 패키지를 OSV 조회 결과와 대조 | 승인 목록과 프로젝트 경로가 설정되지 않으면 조회되지 않음 |

**실제 연결과 예제의 차이**

- 기본 실행은 기존 회사 시스템에 자동 연결된 상태가 아닙니다. 기본 엔진의 연결 상태는 `disconnected`이며 실제 본인 데이터가 없을 수 있습니다.
- `-Demo` 또는 `npm.cmd run demo`는 예제 데이터를 보여 줍니다. 실제 사용자·회사 시스템 연결이나 단계 통과를 뜻하지 않습니다.
- SDP 연결은 담당자가 제공한 설정 파일을 실행 옵션으로 지정해야 합니다. AI 계정 연결과 SDP 연결은 서로 다른 설정·권한 경로입니다.
- 로컬 서버가 켜졌다는 사실은 SDP·XDR·AI·조치 기능이 연결되었다는 증거가 아닙니다.

## 2. 실행 환경과 버전

### 저장소에서 확인한 기준

| 항목 | 현재 파일에서 확인한 값 | 해석 |
| --- | --- | --- |
| 앱 패키지 | `alekov-client-starter` | `package.json` |
| 앱 버전 | `0.2.21` | `package.json` |
| Node.js 기준 | `24.19.0` | `package.json`의 `engines.node`, README의 검수 기준 |
| 실행 스크립트가 허용하는 Node.js | 주 버전 22~24 | `tools/start-alekov.ps1`은 이 범위를 허용하고, 정확히 24.19.0이 아니면 안내 메시지를 표시 |
| npm 의존성 | 외부 npm 의존성 없음 | 현재 README 기준. `package.json`에도 dependencies 항목이 없음 |
| 기본 포트 | `5189` | 실행 스크립트 기본값 및 `src/server.mjs` |
| 기본 브라우저 주소 | `http://127.0.0.1:5189/` | 서버는 loopback 주소 `127.0.0.1`에 바인딩 |
| 서버 실행 방식 | Node.js HTTP 서버 | `src/server.mjs` |

Node.js 기준 버전은 24.19.0을 권장합니다. 실행 스크립트가 22~24의 모든 버전을 허용한다는 사실이 모든 세부 버전에서 시험을 마쳤다는 뜻은 아닙니다. 실제 PC에 설치된 Node.js 버전은 PowerShell에서 직접 확인해야 합니다.

브라우저 화면은 JavaScript ES module과 브라우저 DOM·Fetch 기능을 사용합니다. 저장소에는 Chrome, Edge, Firefox, Safari의 지원 버전표나 브라우저별 통합 검증 결과가 명시되어 있지 않습니다. 따라서 특정 브라우저 버전을 공식 지원한다고 단정하지 않습니다.

실행 도구는 Windows PowerShell 스크립트(`.ps1`)와 Windows 경로·프로세스 API를 사용합니다. macOS/Linux에서 동일한 실행 도구가 지원되는지는 확인되지 않았습니다. 설치형 전체 앱은 이 스크립트로 실행하지 않으며, 설치기가 만든 승인된 바탕화면 바로가기로 실행해야 합니다.

### 버전 확인

앱 폴더에서 다음을 실행합니다.

```powershell
node --version
npm.cmd --version
```

- Node.js가 `v24.19.0`이면 저장소 기준 버전과 일치합니다.
- npm 버전은 현재 `package.json`에 고정되어 있지 않습니다.
- 버전이 다르면 실행 도구의 안내를 먼저 확인합니다. 특별한 지시 없이 임의로 Node.js 버전이나 프로젝트 의존성을 변경하지 마세요.

## 3. 폴더 구조

Git 저장소 최상위에는 `on-client/`가 있고, 실제 앱 실행 폴더는 그 안입니다.

```text
AI-agent-SCAV/                 # Git 저장소 최상위
└── on-client/                 # 앱 폴더: 여기서 실행 명령
    ├── package.json
    ├── .env.example
    ├── README.md
    ├── src/
    │   ├── server.mjs         # 로컬 HTTP 서버와 API 경로
    │   ├── engine.mjs         # 기본·예제 엔진 로딩
    │   ├── engine/            # SDP 호스트 연결 및 검증
    │   ├── connection/        # 로컬 계정·AI 연결 처리
    │   ├── ai/                # 서버 측 AI 서비스
    │   ├── actions/           # 서버 측 조치 처리
    │   └── vulnerabilities/   # 잠금 파일·OSV 조회
    ├── public/
    │   ├── index.html         # 브라우저 문서
    │   ├── app.js             # 제공 화면·요청·상태 관리
    │   ├── style.css
    │   ├── ai-connect.mjs
    │   ├── pc-status-view.mjs
    │   └── vulnerabilities-view.mjs
    ├── student/
    │   ├── extension.mjs      # 학생이 작성하는 화면 함수
    │   └── engine-adapter.mjs # 서버 엔진을 호스트와 연결하는 어댑터
    ├── tools/
    │   ├── start-alekov.ps1   # Windows 실행 도구
    │   └── prepare-native-host.ps1
    ├── docs/                  # 학생·운영·기술 문서
    └── vendor/
```

위 목록은 실행·구성 이해에 필요한 핵심 경로만 표시했습니다. 세부 하위 파일은 저장소의 현재 디렉터리를 기준으로 확인하세요.

## 4. 실행 절차

### 4.1 PowerShell을 여는 위치

PowerShell의 현재 위치는 반드시 앱 폴더인 `on-client`여야 합니다.

저장소 최상위에서 PowerShell을 열었다면:

```powershell
Set-Location .\on-client
Get-Location
```

출력 경로의 마지막 폴더가 `on-client`인지 확인합니다.

파일 탐색기에서 직접 여는 방법도 있습니다.

1. 파일 탐색기에서 프로젝트의 `on-client` 폴더를 엽니다.
2. 주소 표시줄에 `powershell`을 입력하고 Enter를 누릅니다.
3. 열린 PowerShell에서 실행 명령을 입력합니다.

### 4.2 기본 실행

`on-client` 폴더에서 다음 명령을 실행합니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

`-ExecutionPolicy Bypass`는 이 명령 실행에만 적용됩니다. 스크립트는 컴퓨터의 전역 실행 정책을 변경하지 않습니다.

실행 스크립트는 폴더와 파일을 확인하고, Node.js 버전과 포트 사용 여부를 점검한 다음 `src/server.mjs`를 Node.js로 실행합니다. 기본 실행에서는 계정 연결을 위한 개인 보관 설정을 프로젝트 바깥의 Windows 사용자 폴더에 자동 준비할 수 있습니다. 이 준비는 로그인·승인·AI 연결을 완료하지 않습니다.

### 4.3 정상 시작 신호와 브라우저 주소

기본 포트 실행 시 실행 도구에서 다음 안내가 표시되어야 합니다.

```text
케셰브가 켜졌습니다. 브라우저에서 http://127.0.0.1:5189/ 을 여세요.
서버가 응답한 것만 확인했습니다. AI 연결 상태는 화면에서 따로 확인해 주세요.
```

그 다음 브라우저 주소창에 다음 주소를 입력합니다.

```text
http://127.0.0.1:5189/
```

서버 자체 로그에는 `케셰브 연결 확인: http://127.0.0.1:5189`와 같은 시작 메시지가 표시됩니다. 화면 상단에 케셰브 제목과 상태 표시가 보이고, 왼쪽 메뉴에 「보호 현황」·「업무 앱」·「보안 기록」이 보이면 브라우저가 로컬 앱 화면을 불러온 것입니다.

**이 신호가 확인하는 범위는 로컬 서버가 루트 페이지에 응답했다는 사실뿐입니다.** 로그인, SDP/XDR 연결, AI 권한, 모델 응답, 보안 조치 실행의 성공을 의미하지 않습니다.

### 4.4 포트가 이미 사용 중인 경우

기존 프로그램을 강제로 종료하지 마세요. 다른 포트로 실행합니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5190
```

브라우저 주소도 포트 번호를 맞춥니다.

```text
http://127.0.0.1:5190/
```

스크립트의 허용 포트 범위는 1024~65535입니다.

### 4.5 예제 실행과 직접 실행의 차이

예제 데이터로 화면만 확인할 때:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Demo
```

이 모드는 실제 회사 시스템 연결이 아닙니다. SDP 설정과 함께 실행할 수 없습니다.

실행 스크립트를 사용할 수 없는 경우 앱 폴더에서 다음 대체 명령을 사용할 수 있습니다.

```powershell
npm.cmd start
```

이는 `package.json`의 `start` 스크립트(`node src/server.mjs`)를 실행합니다. 실행 도구의 Node.js·포트 사전 검사와 계정 연결용 설정 준비를 대신하지 않으므로 기본 방법보다 우선하지 않습니다.

### 4.6 종료와 재실행

기본 실행:

1. 앱을 실행한 PowerShell 창으로 돌아갑니다.
2. `Ctrl+C`를 누릅니다.
3. 서버 프로세스가 종료된 것을 확인합니다.
4. 다시 실행할 때는 같은 `on-client` 폴더에서 4.2의 명령을 실행합니다.

`-Background` 옵션으로 실행한 경우에는 실행 도구가 안내한 Node 프로세스 번호를 확인하고 작업 관리자에서 해당 Node 프로세스를 종료합니다. 어떤 Node 프로세스인지 확인하지 않고 다른 프로세스를 종료하지 마세요.

## 5. 시스템 구성도

### 5.1 전체 흐름

```mermaid
flowchart TD
    B["브라우저<br/>public/index.html · public/app.js"]
    L["로컬 Node.js HTTP 서버<br/>src/server.mjs<br/>127.0.0.1:5189"]
    S["학생 표시 함수<br/>student/extension.mjs"]
    E["엔진 어댑터<br/>student/engine-adapter.mjs"]
    D["SDP 호스트 엔진<br/>src/engine/sdp-host.mjs"]
    R["담당자가 지정한 SDP HTTPS 릴레이"]
    A["서버 측 AI 서비스·연결 처리<br/>src/ai · src/connection"]
    C["CLCO AI 게이트웨이<br/>운영자 측 앱 권한·모델 정책"]
    V["패키지 스캐너<br/>src/vulnerabilities"]
    O["OSV 공개 조회 API<br/>https://api.osv.dev/v1/querybatch"]
    ACT["서버 조치 서비스<br/>src/actions"]

    B -->|"같은 출처 HTTP 요청"| L
    L -->|"학생 데이터 스냅샷 전달"| S
    L --> E
    E --> D
    D -->|"SDP 설정이 지정된 경우"| R
    L --> A
    A -->|"AI 연결·승인이 준비된 경우"| C
    L --> V
    V -->|"승인된 공개 패키지만 조회"| O
    L --> ACT
    ACT -->|"별도 조치 설정·사람 확인 절차"| R
```

### 5.2 구성 요소별 책임

| 구성 요소 | 실제 파일·경로 | 책임과 제한 |
| --- | --- | --- |
| 브라우저 화면 | `public/index.html`, `public/app.js`, `public/style.css` | 탭·제공 UI·요청·상태 갱신 담당 |
| 학생 화면 | `student/extension.mjs` | 전달된 자료를 학생 표시 영역에 렌더링 |
| 로컬 API | `src/server.mjs` | 요청 검증, 연결 엔진·AI·조치·취약점 서비스 호출, 안전한 응답 반환 |
| 기본 엔진 | `src/engine.mjs` | 연결 엔진을 로드하고 미연결·예제 상태를 구분 |
| SDP 어댑터 | `student/engine-adapter.mjs`, `src/engine/sdp-host.mjs`, `src/engine/sdp-host-config.mjs` | 담당자가 SDP 설정을 지정한 경우에만 호스트의 본인 범위 기능을 앱 엔진에 연결 |
| AI 처리 | `src/ai/`, `src/connection/`, `public/ai-connect.mjs` | 서버 측 앱 권한 확인·AI 연결·모델 점검·사건 설명 |
| 조치 처리 | `src/actions/`, `src/server.mjs` | 준비·사람 확인·실행·결과 조회를 제공 서버에서 처리 |
| 패키지 조회 | `src/vulnerabilities/`, `public/vulnerabilities-view.mjs` | 프로젝트 잠금 파일 및 승인 목록 확인 후 OSV 조회, 결과 표시 |

브라우저 문서의 CSP에는 `connect-src 'self'`가 설정되어 있습니다. 따라서 브라우저 코드는 같은 출처의 로컬 서버 API를 사용합니다. OSV 등 외부 서비스 호출과 AI 인증·자격 처리는 서버 측 코드가 맡으며 브라우저에 API 키·토큰을 전달하는 구조가 아닙니다.

### 5.3 실제 연결의 조건

**접근 제어·기록 경로**

- 서버는 `GET /api/me`, `/api/apps`, `/api/events`, `/api/devices`, `/api/sessions` 등으로 본인 범위 데이터를 제공합니다.
- 연결 모드의 데이터는 엔진 어댑터를 거칩니다. `student/engine-adapter.mjs`의 기본 export는 `evidenceMode: 'disconnected'`입니다.
- `-SdpHostConfig`는 담당자가 안내한 SDP 설정 파일을 지정하는 실행 옵션입니다. 실제 계정·인증서·정책·릴레이 수용 여부는 별도로 확인해야 합니다.
- 서버의 `/api/events` 계약은 `access` 및 `xdr` 종류의 기록을 구분합니다. 실제 XDR 데이터가 보이는지는 연결된 호스트가 본인 범위 기록을 제공하는지에 달려 있습니다.

**AI 경로**

- 계정 연결 확인, AI 앱 승인, 모델 목록 점검, 사건 설명은 각각 별도의 단계입니다.
- 주요 로컬 경로는 `/api/ai/connect/*`, `POST /api/ai/check`, `POST /api/ai/explain`입니다.
- 실제 AI 요청은 `src/ai/`와 `src/connection/`의 서버 측 흐름에서 처리합니다. CLCO는 AI 요청을 중계하는 게이트웨이이며, 학생은 Workbench나 게이트웨이의 비밀 열쇠를 복사하지 않습니다.
- 저장소의 학생용 실행 코드에 공개된 고정 CLCO URL은 확인되지 않아 문서에 임의 주소를 적지 않았습니다.

**패키지 취약점 경로**

- 서버의 `GET /api/vulnerabilities`가 `src/vulnerabilities/project-scan.mjs`를 호출합니다.
- 공개 조회 주소는 코드에 명시된 `https://api.osv.dev/v1/querybatch`입니다.
- `ON_PROJECT_DIRECTORY`가 설정되지 않으면 프로젝트 조회가 `not_configured`로 끝납니다. `ON_APPROVED_PUBLIC_PACKAGES`가 빈 배열이면 승인된 패키지가 없어 외부 조회를 수행하지 않고 `not_checked`가 될 수 있습니다.
- 조회 결과가 없다는 것은 해당 조회 범위와 시점에서 알려진 항목을 찾지 못했다는 뜻이지, 안전을 보장하지 않습니다.

### 5.4 제공 코드와 학생 함수의 경계

`public/app.js`는 `student/extension.mjs`를 불러온 뒤, 각 함수에 제공 상태의 스냅샷을 전달합니다. 반환값은 DOM 요소 또는 텍스트로 취급하며, 학생 렌더링 중 오류가 생겨도 제공 UI의 요청 처리와 분리됩니다.

| 구분 | 함수 | 학생 함수가 담당하는 표시 |
| --- | --- | --- |
| 학생 구현 | `renderIdentity` | 사용자·기기·세션 정보 |
| 학생 구현 | `renderDecision` | 업무 앱 접근 판정과 판정 사유 |
| 학생 구현 | `renderEvents` | 보안 기록 목록, 필터, 상세 내용 |
| 학생 구현 | `renderStatus` | 기기·세션 상태, 알림, 안전한 진단 정보 |
| 학생 구현 | `renderAiConnection` | AI 연결 점검 상태와 안내 |
| 학생 구현 | `renderExplanation` | 선택 사건의 AI 설명, 근거·규칙·상태·제안 |
| 학생 구현 | `renderAction` | 조치의 준비·처리·관측 결과를 읽기 전용으로 표시 |
| 학생 구현 | `renderVulnerabilities` | 패키지별 취약점 조회 상태와 결과 표시 |
| 제공 코드 | `public/app.js` | API 호출, 취소, 요청 세대 관리, 데이터 스냅샷, 제공 화면 상태 |
| 제공 코드 | `src/server.mjs` 및 `src/**` | 서버 검증, 인증·접근 엔진 연결, AI·조치·취약점 서비스 |
| 제공 코드 | `public/index.html`, `public/style.css` | 화면 골격, 접근 가능한 제공 UI, 기본 스타일 |

학생 뷰에 전달되는 제한 API는 `studentApi.get(path)`이며 허용 경로는 `/api/me`, `/api/apps`, `/api/events`, `/api/devices`, `/api/sessions`, `/api/vulnerabilities`, `/api/pc/status`입니다. 학생 API에는 임의 POST 기능이 없습니다.

따라서 학생 함수의 책임은 제공 서버가 반환한 자료를 표시하는 것입니다.

- 접근 허용·거부 판정 규칙을 학생 함수에서 새로 만들지 않습니다.
- AI 설명 함수에서 AI 모델을 직접 호출하지 않습니다. 실제 호출은 제공 서버가 담당합니다.
- `renderAction`에 POST 요청, 확인 티켓 생성, 조치 실행을 추가하지 않습니다. 사람 확인과 실행은 제공 화면의 절차를 이용합니다.
- `renderVulnerabilities`에서 OSV를 직접 호출하지 않습니다. 서버가 조회한 결과를 표시합니다.
- 학생 함수의 화면에 보이는 문구만 바꿔도 서버 판정·인증·실제 조치가 바뀌는 것은 아닙니다.

## 6. 장애 안내와 복구 순서

### 6.1 실행 단계

| 증상·메시지 | 확인 방법 | 복구 순서 |
| --- | --- | --- |
| `Node.js 가 없습니다` | `node --version` 실행 | Node.js 24.19.0 설치 → PowerShell 새 창 열기 → 앱 폴더에서 재실행 |
| 현재 Node.js 버전이 22~24 범위 밖 | `node --version`과 실행 도구 메시지 확인 | 22~24 범위 버전 사용. 수업 기준은 24.19.0 |
| 포트 5189 사용 중 | 실행 도구의 포트 충돌 메시지 확인 | 기존 프로그램을 종료하지 말고 `-Port 5190`으로 실행 → 브라우저도 `:5190` 사용 |
| 앱 폴더가 아니거나 파일을 찾을 수 없음 | `Get-Location`, `Test-Path .\tools\start-alekov.ps1` 확인 | `on-client` 폴더로 이동 → 파일 경로 확인 → 재실행 |
| 서버가 제한 시간 안에 뜨지 않음 | PowerShell에 표시된 전체 메시지, Node 버전, 포트 확인 | 새 설정을 임의로 만들지 말고 오류 메시지를 담당자에게 전달 → 원인 확인 후 재실행 |
| 브라우저에서 페이지가 열리지 않음 | 서버를 실행한 PowerShell 창이 살아 있는지, 주소의 포트가 일치하는지 확인 | 서버를 실행한 뒤 정확한 `127.0.0.1` 주소로 접속. 다른 PC에서 접속하려 하지 않음 |
| 앱은 열리지만 학생 영역에 구현 오류 | `npm.cmd run check` 실행 | 문법 오류 수정 → 서버 재실행 또는 페이지 새로고침 → 콘솔/화면 오류 확인 |

### 6.2 연결·기능 단계

| 증상·코드 예시 | 의미와 확인 방법 | 복구 순서 |
| --- | --- | --- |
| `ENGINE_NOT_CONNECTED`, `disconnected` | 기본 실행에서 기존 엔진이 연결되지 않은 상태 | 담당자가 SDP 연결을 안내했는지 확인 → 승인된 설정 경로로 실행. 학생이 임의 설정 파일을 만들지 않음 |
| `demo`, 예제 데이터 | 예제 엔진의 합성 자료 | 실제 연결 확인이 목적이면 서버 종료 → `-Demo` 없이 재실행하고 담당자 승인 연결을 별도 확인 |
| `SUBJECT_SCOPE_UNVERIFIED`, `ENGINE_RESULT_UNVERIFIED` | 현재 사용자·프로젝트 범위 또는 응답을 검증하지 못함 | 정상·허용으로 간주하지 않음 → 연결·계정·세션을 확인하고 안전한 도움정보를 담당자에게 전달 |
| `ON_AI_PROVISIONING_PENDING` | 현재 계정 연결 또는 앱 전용 AI 권한 준비가 확인되지 않음 | 계정 연결 확인 → AI 앱 승인 확인 → 담당자에게 앱 권한·모델 허용 상태 확인 |
| `WB_CLCO_AUTH_REQUIRED`, `WB_CLCO_ACCESS_BLOCKED` | AI 앱 인증 또는 이용 권한 문제 | 열쇠를 복사하지 말고 계정·앱 승인 상태 확인 → 계속되면 연결 도움정보를 담당자에게 전달 |
| `WB_CLCO_TIMEOUT`, `WB_CLCO_NETWORK_ERROR`, `WB_CLCO_SERVER_UNAVAILABLE` | AI 게이트웨이 또는 네트워크 응답 문제 | 앱 서버가 실행 중인지와 인터넷 연결 확인 → 화면에서 직접 상태를 재확인. 자동 반복 요청은 하지 않음 |
| 이벤트가 없거나 기록 조회 실패 | 연결 엔진이 실제 본인 범위의 기록을 제공하는지 확인 필요 | 빈 목록을 정상·안전으로 단정하지 않음 → SDP 연결과 해당 데이터 조회 권한을 담당자에게 확인 |
| 조치가 미지원·거절·결과 불명 | 조치 설정·원천 권한·대상 상태 또는 결과 관측 문제 | 제공 화면의 결과 조회와 안내를 따름. 학생 코드에서 POST를 보내거나 확인 티켓을 직접 만들지 않음 |
| 취약점 조회 `not_configured` | 프로젝트 잠금 파일 위치를 모름 | 담당자에게 `ON_PROJECT_DIRECTORY` 설정 여부 확인 |
| 취약점 조회 `not_checked` | 승인 목록이 비었거나 조회 대상이 없음 | 담당자에게 `ON_APPROVED_PUBLIC_PACKAGES` 허용 목록과 프로젝트 구성을 확인. 빈 목록은 조회 결과 없음과 다름 |
| 취약점 조회 `partial` 또는 `unverifiable` | 일부 패키지 또는 잠금 파일을 검증하지 못함 | 결과를 완전 조회로 취급하지 않음 → 이미 받은 ID를 보존한 채 제공 화면에서 직접 재조회하거나 담당자에게 전달 |

### 6.3 기본 복구 순서

1. 현재 상태와 오류 코드를 기록합니다. 토큰·비밀번호·개인키·인증 파일 내용을 캡처하거나 전송하지 않습니다.
2. PowerShell의 현재 폴더가 `on-client`인지, Node.js가 실행 도구 허용 범위인지 확인합니다.
3. 앱을 종료한 뒤 포트 충돌 여부와 브라우저 주소를 확인합니다.
4. 동일 프로젝트 폴더에서 기본 실행 명령으로 재실행합니다.
5. 로컬 서버가 정상 응답하는데 특정 연결만 실패하면, 학생 파일을 초기화하지 말고 해당 연결의 도움정보를 담당자에게 전달합니다.
6. 재조회·재승인은 화면에서 요구하는 경우에만 직접 수행합니다. 결과 불명인 조치 요청을 성공 또는 실패로 추정해 반복 실행하지 않습니다.

## 7. 미확인 항목과 운영상 주의

| 항목 | 현재 확인 수준 | 확인되지 않은 내용 |
| --- | --- | --- |
| 학생 PC의 실제 Node.js·npm 버전 | 저장소 기준만 확인 | 개인 PC에 설치된 버전은 실행 전 PowerShell에서 확인해야 함 |
| PowerShell 버전 | Windows PowerShell 실행 스크립트 확인 | 정확한 PowerShell 버전별 지원·시험 결과는 저장소에 명시되지 않음 |
| 브라우저 지원 | ES module 기반 브라우저 화면 확인 | 브라우저별 최소 버전과 호환성 시험표 없음 |
| 실제 SDP/XDR 운영 연결 | 연결 코드·설정 계약 확인 | 개인 인증서·JWT 발급, 운영 릴레이 접속, 실제 학생 계정의 운영 수용은 별도 검증 필요 |
| AI 게이트웨이 운영 권한 | 서버 측 AI·권한 검증 경로 확인 | 현재 계정의 앱 승인, 허용 모델, 사용량·시간 정책은 실행 시점에 담당자가 확인해야 함 |
| OSV 외부 조회 | 코드에 조회 주소와 승인 목록 로직 존재 | 학생 PC의 외부 네트워크 접근, 현재 OSV 응답, 실제 승인 패키지 목록은 확인하지 않음 |
| 보안 조치 실제 효과 | 제공 서버의 별도 조치 경로 확인 | 학생 화면이나 ACK만으로 원천 시스템의 효과·운영 완료를 입증할 수 없음 |
| 설치형 전체 앱 | 실행 스크립트가 별도 승인 실행 경로를 요구 | 이 설명서는 설치형 전체 앱의 설치·운영 절차를 다루지 않음 |

### 설정 파일 관련 주의

- `.env.example`에는 `ON_PORT`, `ON_ENGINE_ADAPTER`, `ON_AI_MODEL`, `ON_PROJECT_DIRECTORY`, `ON_APPROVED_PUBLIC_PACKAGES` 예시가 있습니다.
- `.env.example`은 비밀 없는 예시 파일입니다. `src/server.mjs`는 `process.env`에서 설정을 읽으며, 현재 `package.json`과 서버 진입 코드에서 `.env` 자동 로더를 확인하지 못했습니다. 따라서 `.env.example`을 `.env`로 복사하는 것만으로 설정이 적용된다고 가정하지 마세요.
- 계정 연결·SDP 자격·AI 비밀값은 프로젝트 소스, `.env.example`, Git, 캡처, 제출물, 채팅에 넣지 않습니다. 담당자가 승인한 실행 경로와 개인 보관소를 사용합니다.
- `ON_APPROVED_PUBLIC_PACKAGES`에 넣는 값은 담당자가 공개 조회를 승인한 패키지 목록이어야 합니다. 비공개 패키지 이름이나 사내 전용 정보를 외부 조회에 포함하지 마세요.

## 8. 관련 문서

기존 제공 문서는 수정하지 않았습니다. 세부 절차는 다음 문서를 함께 확인하세요.

- [학생용 시작·종료 안내](STUDENT_LAUNCH_GUIDE.md)
- [학생 시작 안내](GETTING_STARTED_STUDENT.md)
- [연결 오류와 문제 해결](CONNECTION_TROUBLESHOOT.md)
- [SDP 호스트 연결 계약](SDP_HOST_CONNECTION.md)
- [AI 연결 안내](AI_SETUP_GUIDE.md)
- [학생 구현 계약](IMPLEMENTATION_CONTRACT.md)
- [단계별 학습 안내](STUDENT_PROMPTS.md)
- [프로젝트 README](../README.md)


## 9. 로컬 PC 네트워크·방화벽·Windows 기록 조회

이 영역은 제공 코드의 읽기 전용 PC 조회 기능입니다. PC 조회 성공과 SDP 연결 성공은 서로 다른 사실이며, CPU·메모리·디스크·네트워크·방화벽·Windows 기록을 읽었다고 SDP 서버에 연결된 것은 아닙니다.

### 9.1 조회 범위

| 항목 | 읽는 방법 | 표시 기준 |
| --- | --- | --- |
| 네트워크 | Node.js `os.networkInterfaces()` | 비내부 인터페이스 이름, IPv4/IPv6 주소, 넷마스크/CIDR. MAC 주소는 표시하지 않음 |
| 방화벽 | PowerShell `Get-NetFirewallProfile` | Domain·Private·Public 프로필의 읽기 결과만 표시 |
| System 기록 | PowerShell `Get-WinEvent` | 최근 24시간 Level 2(오류)·Level 3(경고) 집계 |
| Application 기록 | PowerShell `Get-WinEvent` | 최근 24시간 Level 2(오류)·Level 3(경고) 집계 |

Windows 기록은 로그별 최대 5,000개 표본을 집계합니다. 표본 상한을 넘으면 일부 집계로 표시합니다. System과 Application 중 한쪽 읽기가 실패해도 다른 쪽의 성공 결과는 유지하고, 실패한 로그만 `확인 불가`와 사유로 표시합니다.

**경고·오류 건수는 침해 또는 공격 탐지 결과가 아닙니다.** Windows 이벤트 로그의 일반 경고·오류 집계이며 보안 사고·공격·침투 판정으로 해석하면 안 됩니다.

### 9.2 권한과 안전 제한

- 앱은 일반 사용자 권한으로 실행합니다. 관리자 권한 상승이나 `RunAs` 실행을 사용하지 않습니다.
- 방화벽은 `Get-NetFirewallProfile`로 읽기만 합니다. `Set-NetFirewallProfile`, 규칙 추가·삭제 등 설정 변경을 하지 않습니다.
- Windows 기록은 `Get-WinEvent`로 읽기만 합니다. 로그 삭제·초기화·변경을 하지 않습니다.
- 읽기 권한이 부족하면 해당 항목을 `확인 불가 · 읽기 권한 없음`으로 표시합니다. 관리자 권한으로 재실행하지 않습니다.
- 네트워크 주소는 로컬 PC 화면에서만 표시하며 원격 전송이나 AI 입력에 추가하지 않습니다.
- 공격·침투를 흉내 내는 시험은 수행하지 않습니다. 자동 검증은 합성 입력을 사용하는 단위 테스트만 수행합니다.

### 9.3 측정 시각과 단위

- CPU는 `%`, 메모리·디스크는 `GiB`, 네트워크 주소는 IPv4/IPv6 주소와 CIDR, 이벤트는 `건`으로 표시합니다.
- PC 지표마다 조회 완료 시각을 표시합니다. 이벤트에는 최근 24시간의 조회 시작·종료 시각도 표시합니다.
- 상단 대시보드의 직전 측정 비교는 실제 성공한 PC 실측값만 사용합니다. CPU는 퍼센트포인트(%p), 메모리 사용량과 디스크 여유 공간은 GiB 차이로 표시합니다.
- 첫 측정에는 `직전 측정 없음`, 현재 또는 이전 값이 확인되지 않으면 `비교 불가`를 표시합니다.
- 변화량 비교와 그래프 이력은 브라우저 실행 중 최근 성공 측정 최대 24개를 메모리에 보관합니다. 새로고침 후에는 초기화됩니다.
- 예제 모드의 보안 기록에는 예제 데이터 표시를 붙입니다. 예제값은 실제 PC 측정값으로 사용하지 않습니다.

### 9.4 SDP 상태 구분

SDP 카드의 `연결됨`은 `/api/me`에서 실제 연결 엔진의 성공한 identity 응답을 받은 경우에만 표시합니다. 연결이 구성되지 않았으면 `SDP 미연결`, 예제 모드는 `SDP 미연결 · 예제 모드`, 응답을 검증할 수 없으면 `확인 불가`로 표시합니다. 이 상태는 로컬 PC 조회 결과와 독립적입니다.

### 9.5 재현 및 확인 순서

앱 폴더(`on-client`)에서 다음을 실행합니다.

```powershell
node --check src/pc-status.mjs
node --check src/server.mjs
node --check public/app.js
node --check public/pc-status-view.mjs
node --test tools/pc-status.test.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
```

브라우저에서 `http://127.0.0.1:5189/`을 열고 `내 PC 확인`을 누릅니다. 네트워크 → 방화벽 → System → Application → 각 항목의 조회 시각·단위·실패 사유 → SDP 연결 카드 순서로 확인합니다. 같은 버튼을 다시 눌러 직전 측정 변화량이 실제 두 측정값을 비교하는지 확인합니다. 이 과정에서 관리자 권한 요청이나 공격 모의는 하지 않습니다.
