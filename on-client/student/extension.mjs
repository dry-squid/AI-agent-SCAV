// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions } = {}) {
      const root = document.createElement('section');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
      };

      const displayValue = (value) =>
        value == null || value === '' ? '확인 불가' : String(value);

      const modeText = (entry) => {
        const mode = entry?.mode ?? entry?.meta?.mode ?? 'unknown';

        if (mode === 'demo') return '예제 자료';
        if (mode === 'disconnected') return '연결 없음';
        return '확인 불가';
      };

      const deviceStatusText = (status) => {
        if (status === 'compliant') return '보안 기준 충족';
        if (status === 'noncompliant') return '보안 기준 미충족';
        return '확인 불가';
      };

      const sessionStatusText = (status) => {
        if (status === 'active') return '활성';
        if (status === 'expired') return '만료';
        if (status === 'revoked') return '철회됨';
        return '확인 불가';
      };

      const renderEntry = (title, entry, renderOk) => {
        const section = document.createElement('section');
        appendText(section, 'h3', title);
        appendText(section, 'p', `모드: ${modeText(entry)}`);

        if (entry?.status === 'loading') {
          appendText(section, 'p', '불러오는 중');
        } else if (entry?.status === 'error') {
          const message = entry?.error?.message;
          const errorText =
            message == null || String(message) === ''
              ? '확인 불가'
              : `연결 실패: ${String(message)}`;
          appendText(section, 'p', errorText);
        } else if (entry?.status === 'ok') {
          renderOk(entry?.data, section);
        } else {
          appendText(section, 'p', '확인 불가');
        }

        root.appendChild(section);
      };

      renderEntry('현재 사용자·기기·세션', me, (data, section) => {
        appendText(section, 'p', `사용자 이름: ${displayValue(data?.user?.label)}`);
        appendText(section, 'p', `사용자 ID: ${displayValue(data?.user?.id)}`);
        appendText(section, 'p', `기기 이름: ${displayValue(data?.device?.label)}`);
        appendText(section, 'p', `기기 ID: ${displayValue(data?.device?.id)}`);
        appendText(section, 'p', `기기 상태: ${deviceStatusText(data?.device?.status)}`);
        appendText(section, 'p', `세션 ID: ${displayValue(data?.session?.id)}`);
        appendText(section, 'p', `세션 상태: ${sessionStatusText(data?.session?.status)}`);
      });

      renderEntry('기기 목록', devices, (data, section) => {
        if (!Array.isArray(data)) return;

        data.forEach((device, index) => {
          appendText(
            section,
            'p',
            `기기 ${index + 1}: ${displayValue(device?.label)} · ID: ${displayValue(device?.id)} · 상태: ${deviceStatusText(device?.status)}`
          );
        });
      });

      renderEntry('세션 목록', sessions, (data, section) => {
        if (!Array.isArray(data)) return;

        data.forEach((session, index) => {
          appendText(
            section,
            'p',
            `세션 ${index + 1}: ID: ${displayValue(session?.id)} · 상태: ${sessionStatusText(session?.status)}`
          );
        });
      });

      return root;
    },
    renderDecision({ status, mode, data, error, appId } = {}) {
      const root = document.createElement('section');
      const appendText = (tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
      };
      const displayValue = (value) =>
        typeof value === 'string' && value.trim().length > 0 ? value : '확인 불가';
      const modeLabels = {
        connected: '연결됨',
        demo: '예제 데이터(demo) · 실제 연결 아님',
        disconnected: '연결 없음',
        unknown: '연결 상태 확인 불가',
      };
      const currentMode =
        typeof mode === 'string' && Object.hasOwn(modeLabels, mode) ? mode : 'unknown';

      const heading = document.createElement('h3');
      heading.textContent = '접속 판정';
      root.appendChild(heading);

      const label = document.createElement('label');
      label.htmlFor = 'student-decision-status';
      label.textContent = '판정 상태';
      root.appendChild(label);

      const statusOutput = document.createElement('output');
      statusOutput.id = 'student-decision-status';
      statusOutput.setAttribute('aria-live', 'polite');
      root.appendChild(statusOutput);

      const setStatus = (value) => {
        statusOutput.textContent = value;
      };

      appendText('p', `연결 상태: ${modeLabels[currentMode]}`);

      if (status === 'idle') {
        setStatus('앱을 골라 접속을 요청하세요');
      } else if (status === 'loading') {
        setStatus('판정 확인 중');
      } else if (status === 'ok') {
        const decisionLabels = {
          allow: '접근 허용(allow)',
          deny: '접근 거부(deny)',
          challenge: '추가 인증 또는 확인 필요(challenge)',
          unknown: '확인 불가(unknown)',
        };
        const decision =
          typeof data?.decision === 'string' && Object.hasOwn(decisionLabels, data.decision)
            ? data.decision
            : 'unknown';

        setStatus(decisionLabels[decision]);

        if (decision === 'allow') {
          appendText('p', '정책상 허용이며 실제 접속 성공을 보장하지 않습니다.');
        } else if (decision === 'deny') {
          appendText('p', '서버 판정은 접근 거부입니다.');
        } else if (decision === 'challenge') {
          appendText('p', '이 화면은 추가 인증 또는 확인을 대신 수행하지 않습니다.');
        } else {
          appendText('p', '판정을 확인할 수 없습니다. 허용으로 간주하지 않습니다.');
        }

        appendText('p', `앱 ID: ${displayValue(data?.appId ?? appId)}`);
        appendText('p', `판정 이유: ${displayValue(data?.reason)}`);
        appendText('p', `확인 시각: ${displayValue(data?.checkedAt)}`);
      } else if (status === 'error') {
        const message = displayValue(error?.message);
        setStatus('요청 실패');
        appendText('p', `요청 실패: ${message}`);
        appendText('p', '이것은 접근 거부 판정이 아닙니다.');
        appendText('p', `앱 ID: ${displayValue(appId)}`);
      } else {
        setStatus('확인 불가(unknown)');
        appendText('p', '판정 상태를 확인할 수 없습니다. 허용으로 간주하지 않습니다.');
      }

      return root;
    },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
