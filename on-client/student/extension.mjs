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
    renderDecision() { return '학생 구현 대기: 서버의 판정과 이유를 연결하세요.'; },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
