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
    renderEvents({ status, mode, data, error } = {}) {
      const root = document.createElement('section');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
        return element;
      };
      const displayValue = (value, fallback = '확인 불가') =>
        value == null || String(value).trim() === '' ? fallback : String(value);

      const modeLabels = {
        connected: '연결됨',
        demo: '예제 데이터(demo) · 실제 연결 아님',
        disconnected: '연결 없음',
        unknown: '연결 상태 확인 불가',
      };
      const currentMode =
        typeof mode === 'string' && Object.hasOwn(modeLabels, mode) ? mode : 'unknown';

      appendText(root, 'h3', '내 접속 기록과 XDR 경보');

      if (status === 'CONTRACT_MISMATCH' || error?.code === 'CONTRACT_MISMATCH') {
        appendText(root, 'p', '확인 불가: 기록 응답 형식을 확인할 수 없습니다.');
        return root;
      }

      if (status === 'loading') {
        appendText(root, 'p', '기록을 불러오는 중');
        appendText(root, 'p', `연결 상태: ${modeLabels[currentMode]}`);
        return root;
      }

      if (status === 'error') {
        appendText(
          root,
          'p',
          `기록을 불러오지 못했습니다: ${displayValue(error?.message)}`
        );
        appendText(root, 'p', `연결 상태: ${modeLabels[currentMode]}`);
        return root;
      }

      if (status === 'idle') {
        appendText(root, 'p', '아직 불러온 기록이 없습니다.');
        appendText(root, 'p', `연결 상태: ${modeLabels[currentMode]}`);
        return root;
      }

      if (status !== 'ok' || !Array.isArray(data)) {
        appendText(root, 'p', '확인 불가: 기록 상태 또는 자료 형식을 확인할 수 없습니다.');
        return root;
      }

      // 받은 배열은 변경하지 않고 복사본만 최신순으로 정렬한다.
      const events = data.slice().sort((a, b) => {
        const aTime = Date.parse(a?.at ?? '');
        const bTime = Date.parse(b?.at ?? '');
        const aValid = Number.isFinite(aTime);
        const bValid = Number.isFinite(bTime);

        if (aValid && bValid) return bTime - aTime;
        if (aValid) return -1;
        if (bValid) return 1;
        return String(b?.at ?? '').localeCompare(String(a?.at ?? ''));
      });

      appendText(root, 'p', `연결 상태: ${modeLabels[currentMode]}`);

      if (events.length === 0) {
        appendText(root, 'p', '표시할 기록이 없습니다');
        return root;
      }

      const filterGroup = document.createElement('div');
      const createFilter = (id, accessibleName, values) => {
        const label = document.createElement('label');
        label.htmlFor = id;
        label.textContent = accessibleName;

        const select = document.createElement('select');
        select.id = id;
        select.setAttribute('aria-label', accessibleName);

        const allOption = document.createElement('option');
        allOption.value = 'all';
        allOption.textContent = '전체';
        select.appendChild(allOption);

        values.forEach((value) => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = value;
          select.appendChild(option);
        });

        filterGroup.appendChild(label);
        filterGroup.appendChild(select);
        return select;
      };
      const distinctValues = (values) =>
        Array.from(new Set(values.filter((value) =>
          typeof value === 'string' && value.length > 0
        )));

      const kindFilter = createFilter(
        'student-events-kind-filter',
        '기록 종류',
        distinctValues(events.map((event) => event?.kind))
      );
      const appFilter = createFilter(
        'student-events-app-filter',
        '업무 앱',
        distinctValues(events.map((event) => event?.appId))
      );
      const accessFilter = createFilter(
        'student-events-access-filter',
        '접속 상태',
        distinctValues(events.map((event) => event?.state?.access))
      );
      root.appendChild(filterGroup);

      const list = document.createElement('ul');
      list.setAttribute('aria-label', '보안 기록 목록');
      root.appendChild(list);

      const kindLabels = {
        access: '접속',
        xdr: 'XDR 경보',
      };
      const stateLabels = {
        access: {
          allowed: '허용됨',
          denied: '거부됨',
          unknown: '확인 불가',
        },
        session: {
          active: '활성',
          expired: '만료',
          revoked: '철회됨',
          unknown: '확인 불가',
        },
        device: {
          compliant: '보안 기준 충족',
          noncompliant: '보안 기준 미충족',
          unknown: '확인 불가',
        },
      };
      const formatState = (kind, value) => {
        const code = displayValue(value, 'unknown');
        const label = Object.hasOwn(stateLabels[kind], code)
          ? stateLabels[kind][code]
          : '확인 불가';
        return `${label}(${code})`;
      };

      let selectedDetail = null;
      let selectedButton = null;

      const appendEvidenceOrRules = (parent, title, entries, emptyText) => {
        appendText(parent, 'h4', title);
        if (!Array.isArray(entries) || entries.length === 0) {
          appendText(parent, 'p', emptyText);
          return;
        }
        const items = document.createElement('ul');
        entries.forEach((entry) => {
          const item = document.createElement('li');
          item.textContent =
            `ID: ${displayValue(entry?.id)} · 내용: ${displayValue(entry?.text)}`;
          items.appendChild(item);
        });
        parent.appendChild(items);
      };

      const renderList = () => {
        // 필터가 바뀌어 목록을 다시 그릴 때 상세 선택도 초기화한다.
        if (selectedDetail) selectedDetail.hidden = true;
        if (selectedButton) selectedButton.setAttribute('aria-expanded', 'false');
        selectedDetail = null;
        selectedButton = null;
        list.replaceChildren();

        const filtered = events.filter((event) =>
          (kindFilter.value === 'all' || event?.kind === kindFilter.value)
          && (appFilter.value === 'all' || event?.appId === appFilter.value)
          && (accessFilter.value === 'all' || event?.state?.access === accessFilter.value)
        );

        if (filtered.length === 0) {
          const emptyItem = document.createElement('li');
          emptyItem.textContent = '선택한 조건에 해당하는 기록이 없습니다.';
          list.appendChild(emptyItem);
          return;
        }

        filtered.forEach((event, index) => {
          const item = document.createElement('li');
          item.setAttribute('data-student-event-id', displayValue(event?.id, ''));

          appendText(item, 'p', `사건 ID: ${displayValue(event?.id)}`);
          appendText(item, 'p', `시각: ${displayValue(event?.at)}`);
          const kindCode = displayValue(event?.kind, 'unknown');
          const kindLabel = Object.hasOwn(kindLabels, kindCode)
            ? kindLabels[kindCode]
            : `확인 불가(${kindCode})`;
          appendText(item, 'p', `종류: ${kindLabel}(${kindCode})`);
          appendText(item, 'p', `업무 앱: ${displayValue(event?.appId, '앱 확인 불가')}`);
          appendText(item, 'p', `요약: ${displayValue(event?.summary)}`);

          const detailButton = document.createElement('button');
          detailButton.type = 'button';
          detailButton.textContent = `${displayValue(event?.id)} 상세`;
          detailButton.setAttribute('aria-label', `${displayValue(event?.id)} 상세`);
          detailButton.setAttribute('aria-expanded', 'false');

          const detailId = `student-event-detail-${index}`;
          detailButton.setAttribute('aria-controls', detailId);

          const detail = document.createElement('section');
          detail.id = detailId;
          detail.hidden = true;
          detail.setAttribute('data-student-event-detail', displayValue(event?.id, ''));

          appendText(detail, 'h4', '기록 상세');
          appendText(detail, 'p', `사건 ID: ${displayValue(event?.id)}`);
          appendText(detail, 'p', `업무 앱: ${displayValue(event?.appId, '앱 확인 불가')}`);
          appendEvidenceOrRules(detail, '근거', event?.evidence, '근거가 없습니다.');
          appendEvidenceOrRules(detail, '적용 규칙', event?.rules, '적용 규칙이 없습니다.');

          appendText(detail, 'h4', '접속·세션·기기 상태');
          appendText(detail, 'p', `접속 상태: ${formatState('access', event?.state?.access)}`);
          appendText(detail, 'p', `세션 상태: ${formatState('session', event?.state?.session)}`);
          appendText(detail, 'p', `기기 상태: ${formatState('device', event?.state?.device)}`);

          const unsupportedActions = Array.isArray(event?.supportedActions)
            ? event.supportedActions.filter((action) => typeof action === 'string' && action.length > 0)
            : [];
          if (unsupportedActions.length > 0) {
            appendText(detail, 'h4', '미지원 조치');
            unsupportedActions.forEach((action) => {
              const actionRow = document.createElement('div');
              const unsupportedButton = document.createElement('button');
              unsupportedButton.type = 'button';
              unsupportedButton.disabled = true;
              unsupportedButton.textContent = `${action} 미지원`;
              actionRow.appendChild(unsupportedButton);
              appendText(actionRow, 'p', '조치 실행 연결은 준비 중입니다. 이 버튼은 요청을 보내지 않습니다.');
              detail.appendChild(actionRow);
            });
          }

          detailButton.addEventListener('click', () => {
            if (selectedDetail === detail) {
              detail.hidden = true;
              detailButton.setAttribute('aria-expanded', 'false');
              selectedDetail = null;
              selectedButton = null;
              return;
            }
            if (selectedDetail) selectedDetail.hidden = true;
            if (selectedButton) selectedButton.setAttribute('aria-expanded', 'false');
            detail.hidden = false;
            detailButton.setAttribute('aria-expanded', 'true');
            selectedDetail = detail;
            selectedButton = detailButton;
          });

          item.appendChild(detailButton);
          item.appendChild(detail);
          list.appendChild(item);
        });
      };

      [kindFilter, appFilter, accessFilter].forEach((filter) => {
        filter.addEventListener('change', renderList);
      });
      renderList();

      return root;
    },
    renderStatus({ devices, sessions, notifications, diagnostics, mode } = {}) {
      const root = document.createElement('section');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        parent.appendChild(element);
        return element;
      };
      const displayValue = (value, fallback = '확인 불가') =>
        value == null || String(value).trim() === '' ? fallback : String(value);
      const secretPattern = /(?:Bearer\s+\S+|sk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}|(?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*\S+)/i;
      const safeMessage = (value) => {
        if (typeof value !== 'string' || value.trim() === '') return '세부 오류 정보가 없습니다.';
        return value
          .replace(/Bearer\s+\S+/gi, 'Bearer [비밀값 숨김]')
          .replace(/\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\b/gi, '[비밀값 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*)\S+/gi, '$1[비밀값 숨김]')
          .slice(0, 500);
      };
      const safeField = (value) => {
        if (typeof value !== 'string' || value.trim() === '' || value.length > 200 || secretPattern.test(value)) {
          return '확인 불가';
        }
        return value.replace(/[\u0000-\u001f\u007f]/g, '');
      };
      const modeLabels = {
        connected: '연결됨',
        demo: '예제 데이터(demo) · 실제 연결 아님',
        disconnected: '연결 없음',
        unknown: '연결 상태 확인 불가',
      };
      const currentMode =
        typeof mode === 'string' && Object.hasOwn(modeLabels, mode) ? mode : 'unknown';

      const deviceLabels = {
        compliant: '보안 기준 충족',
        noncompliant: '보안 기준 미충족',
        unknown: '확인 불가',
      };
      const sessionLabels = {
        active: '활성',
        expired: '만료',
        revoked: '철회됨',
        unknown: '확인 불가',
      };

      appendText(root, 'h3', '기기·세션·알림·도움정보');
      appendText(root, 'p', `연결 상태: ${modeLabels[currentMode]}`);

      const renderCollection = (title, resource, kind) => {
        const section = document.createElement('section');
        appendText(section, 'h4', title);
        if (kind === 'sessions') {
          appendText(section, 'p', '현재 검증된 연결 하나만 표시하며 지난 세션 목록이 아닙니다.');
        }

        if (!resource || resource.status === 'idle') {
          appendText(section, 'p', `${title} 자료가 아직 요청되지 않았습니다.`);
        } else if (resource.status === 'loading') {
          appendText(section, 'p', `${title} 불러오는 중`);
        } else if (resource.status === 'error') {
          const code = resource.error?.code;
          const timeoutCodes = ['REQUEST_TIMEOUT', 'ENGINE_TIMEOUT', 'TIMEOUT', 'ETIMEDOUT', 'WB_CLCO_TIMEOUT'];
          const message = safeMessage(resource.error?.message);
          const subject = kind === 'devices' ? '기기를' : '세션을';
          const errorText = timeoutCodes.includes(code)
            ? title + ' 정보 불러오기 시간 초과: ' + message
            : subject + ' 불러오지 못했습니다: ' + message;
          appendText(section, 'p', errorText);
          appendText(section, 'p', '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요');
        } else if (resource.status === 'ok') {
          if (!Array.isArray(resource.data)) {
            appendText(section, 'p', `${title} 응답을 확인할 수 없습니다.`);
          } else if (resource.data.length === 0) {
            appendText(section, 'p', kind === 'devices' ? '등록된 기기가 없음' : '현재 연결 없음');
          } else {
            const list = document.createElement('ul');
            resource.data.forEach((entry) => {
              const item = document.createElement('li');
              if (kind === 'devices') {
                const code = displayValue(entry?.status, 'unknown');
                const label = Object.hasOwn(deviceLabels, code) ? deviceLabels[code] : '확인 불가';
                item.textContent = `기기: ${displayValue(entry?.label)} · 상태: ${label}(${code})`;
              } else {
                const code = displayValue(entry?.status, 'unknown');
                const label = Object.hasOwn(sessionLabels, code) ? sessionLabels[code] : '확인 불가';
                item.textContent = `세션 ID: ${displayValue(entry?.id)} · 상태: ${label}(${code})`;
              }
              list.appendChild(item);
            });
            section.appendChild(list);
          }
        } else {
          appendText(section, 'p', `${title} 상태를 확인할 수 없습니다.`);
        }

        root.appendChild(section);
      };

      renderCollection('기기', devices, 'devices');
      renderCollection('세션', sessions, 'sessions');

      const notificationSection = document.createElement('section');
      appendText(notificationSection, 'h4', '주의 알림');
      if (!Array.isArray(notifications) || notifications.length === 0) {
        appendText(notificationSection, 'p', '주의할 알림이 없습니다');
      } else {
        const list = document.createElement('ul');
        notifications.forEach((notification) => {
          const item = document.createElement('li');
          const resource = safeField(String(notification?.resource ?? ''));
          const rawCode = typeof notification?.code === 'string' ? notification.code : '';
          const code = /^[A-Za-z0-9_.:-]{1,80}$/.test(rawCode) && !secretPattern.test(rawCode)
            ? rawCode
            : '확인 불가';
          item.textContent =
            `자료: ${resource} · 코드: ${code} · 내용: ${safeMessage(notification?.message)}`;
          list.appendChild(item);
        });
        notificationSection.appendChild(list);
      }
      root.appendChild(notificationSection);

      const diagnosticsSection = document.createElement('section');
      appendText(diagnosticsSection, 'h4', '도움정보');
      let copyPayload = null;
      let copyStatus = null;

      if (!diagnostics || diagnostics.status === 'idle') {
        appendText(diagnosticsSection, 'p', '도움정보를 아직 확인하지 않았습니다.');
      } else if (diagnostics.status === 'loading') {
        appendText(diagnosticsSection, 'p', '도움정보 불러오는 중');
      } else if (diagnostics.status === 'error') {
        const code = diagnostics.error?.code;
        const timeoutCodes = ['REQUEST_TIMEOUT', 'ENGINE_TIMEOUT', 'TIMEOUT', 'ETIMEDOUT'];
        const message = safeMessage(diagnostics.error?.message);
        appendText(
          diagnosticsSection,
          'p',
          timeoutCodes.includes(code)
            ? `도움정보 불러오기 시간 초과: ${message}`
            : `도움정보를 불러오지 못했습니다: ${message}`
        );
        appendText(diagnosticsSection, 'p', '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요');
      } else if (diagnostics.status === 'ok' && diagnostics.data && typeof diagnostics.data === 'object' && !Array.isArray(diagnostics.data)) {
        const data = diagnostics.data;
        const engine = data.engine && typeof data.engine === 'object' ? data.engine : {};
        const hasDiagnosticData = [data.requestId, data.component, data.version, data.checkedAt, engine.mode, engine.code]
          .some((value) => typeof value === 'string' && value.trim() !== '');
        if (!hasDiagnosticData) {
          appendText(diagnosticsSection, 'p', '도움정보가 없습니다.');
        } else {
          copyPayload = {
            requestId: safeField(data.requestId),
            component: safeField(data.component),
            version: safeField(data.version),
            checkedAt: safeField(data.checkedAt),
            engine: {
              mode: safeField(engine.mode),
              code: safeField(engine.code),
            },
          };
        const fields = [
          ['요청 ID', copyPayload.requestId],
          ['구성 요소', copyPayload.component],
          ['버전', copyPayload.version],
          ['확인 시각', copyPayload.checkedAt],
          ['엔진 모드', copyPayload.engine.mode],
          ['엔진 코드', copyPayload.engine.code],
        ];
        fields.forEach(([label, value]) => appendText(diagnosticsSection, 'p', `${label}: ${value}`));
        }
      } else {
        appendText(diagnosticsSection, 'p', '도움정보를 확인할 수 없습니다.');
      }

      appendText(
        diagnosticsSection,
        'p',
        '이 정보는 도움 요청에 사용할 안전한 진단 정보입니다.'
      );
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.textContent = '도움정보 복사';
      copyButton.disabled = copyPayload === null;
      diagnosticsSection.appendChild(copyButton);

      copyStatus = appendText(diagnosticsSection, 'p', '복사 전에는 어디에도 전송되지 않습니다.');
      copyButton.addEventListener('click', async () => {
        if (!copyPayload) return;
        try {
          if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
            throw new Error('CLIPBOARD_UNAVAILABLE');
          }
          await navigator.clipboard.writeText(JSON.stringify(copyPayload, null, 2));
          copyStatus.textContent = '안전한 도움정보를 클립보드에 복사했습니다.';
        } catch {
          copyStatus.textContent = '복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.';
        }
      });

      root.appendChild(diagnosticsSection);
      return root;
    },
    renderVulnerabilities({ status, mode, data, error } = {}) {
      // 매 호출마다 새 DOM을 반환한다. loading/error/재조회 때 이전 표가 재사용되지 않는다.
      const root = document.createElement('section');
      root.setAttribute('data-student-vulnerabilities', 'true');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value == null ? '' : String(value);
        parent.appendChild(element);
        return element;
      };
      const cleanText = (value, maxLength = 500) => {
        if (typeof value !== 'string' || value.trim() === '') return '';
        return value
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
          .slice(0, maxLength)
          .trim();
      };
      const safeErrorMessage = (value) => {
        if (typeof value !== 'string' || value.trim() === '') {
          return '세부 오류 정보가 없습니다.';
        }
        return value
          .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, '[비밀키 숨김]')
          .replace(/Bearer\s+[^\s,;]+/gi, 'Bearer [비밀값 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|secret|token|비밀번호|토큰|비밀키)\s*[:=]\s*)["']?[^\s,;"']+/gi, '$1[비밀값 숨김]')
          .replace(/[?&](?:api[_-]?key|token|secret|password|signature)=([^&\s]+)/gi, '[비밀값 숨김]')
          .replace(/\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\b/gi, '[비밀값 숨김]')
          .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[비밀값 숨김]')
          .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[비밀값 숨김]')
          .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[토큰 숨김]')
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
          .slice(0, 500)
          .trim();
      };
      const displayValue = (value, fallback = '확인 불가') => {
        if (typeof value === 'string') return cleanText(value, 500) || fallback;
        if (typeof value === 'number' && Number.isFinite(value)) return String(value);
        if (typeof value === 'boolean') return String(value);
        return fallback;
      };
      const isExactVersion = (value) =>
        typeof value === 'string'
        && value.length <= 100
        && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(value);
      const safeCode = (value) =>
        typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,100}$/.test(value)
          ? value
          : '';

      const outerStatusLabels = {
        idle: '조회 전(idle)',
        loading: '조회 중(loading)',
        error: '조회 실패(error)',
        ok: '조회 응답 수신(ok)',
      };
      const state = Object.hasOwn(outerStatusLabels, status) ? status : 'error';

      appendText(root, 'h3', '설치 패키지 취약점 조회');
      const statusLabel = document.createElement('label');
      statusLabel.htmlFor = 'student-vulnerabilities-status';
      statusLabel.textContent = '조회 상태';
      root.appendChild(statusLabel);

      const statusOutput = document.createElement('output');
      statusOutput.id = 'student-vulnerabilities-status';
      statusOutput.setAttribute('aria-live', 'polite');
      statusOutput.textContent = outerStatusLabels[state];
      root.appendChild(statusOutput);
      root.setAttribute('data-state', state);

      if (mode != null && cleanText(String(mode), 80)) {
        appendText(root, 'p', '연결 모드: ' + cleanText(String(mode), 80));
      }

      if (state === 'idle') {
        appendText(root, 'p', '아직 조회하지 않았습니다. 조회 전(idle)');
        appendText(root, 'p', '취약점 조회는 제공 화면의 조회 기능을 직접 실행해야 합니다.');
        return root;
      }

      if (state === 'loading') {
        appendText(root, 'p', 'OSV 패키지 조회 중입니다. 이전 조회 결과는 현재 결과로 표시하지 않습니다.');
        return root;
      }

      if (state === 'error') {
        const code = safeCode(error?.code);
        if (code) appendText(root, 'p', '오류 코드: ' + code);
        appendText(root, 'p', '조회 실패: ' + safeErrorMessage(error?.message));
        appendText(root, 'p', '조회 실패는 취약점 없음이 아닙니다. 이전 결과를 현재 결과로 간주하지 마세요.');
        appendText(root, 'p', '다시 확인하려면 제공 화면의 취약점 조회 기능을 직접 실행하세요. 자동 재조회는 하지 않습니다.');
        return root;
      }

      const scan = data && typeof data === 'object' && !Array.isArray(data) ? data : null;
      const scanStatusLabels = {
        complete: '모두 조회(complete)',
        partial: '일부 조회 실패(partial)',
        not_checked: '아직 조회 안 함(not_checked)',
        not_configured: '조회 준비 미완료 / 프로젝트 설정 없음(not_configured)',
        unverifiable: 'lock 파일 확인 불가(unverifiable)',
      };
      const scanStatus = scan && Object.hasOwn(scanStatusLabels, scan.status)
        ? scan.status
        : 'unverifiable';

      appendText(root, 'p', '전체 조회 상태: ' + scanStatusLabels[scanStatus]);
      if (scanStatus === 'partial') {
        appendText(root, 'p', '일부 패키지 조회가 실패했습니다. 이미 확인된 취약점 ID는 아래에 그대로 표시합니다.');
      } else if (scanStatus === 'not_configured') {
        appendText(root, 'p', '프로젝트 설정이 없어 패키지 취약점을 확인하지 않았습니다.');
      } else if (scanStatus === 'not_checked') {
        appendText(root, 'p', '조회 대상 패키지가 없어 아직 취약점 조회를 수행하지 않았습니다.');
      } else if (scanStatus === 'unverifiable') {
        appendText(root, 'p', '잠금 파일 또는 조회 결과를 검증할 수 없습니다. 취약점이 없다는 뜻이 아닙니다.');
      }

      // 전체 결과 메타데이터는 실제 입력에 존재하는 필드만 표시한다.
      if (scan && scan.lockfileVersion != null && scan.lockfileVersion !== '') {
        appendText(root, 'p', 'lockfileVersion: ' + displayValue(scan.lockfileVersion));
      }
      if (scan && scan.lockfileHash != null && scan.lockfileHash !== '') {
        appendText(root, 'p', 'lockfileHash: ' + displayValue(scan.lockfileHash));
      }
      if (scan && scan.checkedAt != null && scan.checkedAt !== '') {
        appendText(root, 'p', '전체 조회 시각: ' + displayValue(scan.checkedAt));
      }

      const packages = scan && Array.isArray(scan.packages) ? scan.packages : [];
      if (packages.length === 0) {
        if (scanStatus === 'complete') {
          appendText(root, 'p', '표시할 패키지 결과가 없습니다. 이는 개별 패키지의 취약점 없음 판정과 구분됩니다.');
        } else if (scanStatus === 'partial') {
          appendText(root, 'p', '부분 조회 결과에 표시할 패키지가 없습니다. 전체 결과는 확인 불가입니다.');
        } else {
          appendText(root, 'p', '표시할 패키지 조회 결과가 없습니다.');
        }
        return root;
      }

      const packageStatusLabels = {
        known_vulnerabilities: '알려진 항목 있음',
        none_found: '조회 범위에서 알려진 항목 없음(안전 보장 아님)',
        unverifiable: '조회 확인 불가',
      };

      const table = document.createElement('table');
      table.setAttribute('aria-label', '설치 패키지별 취약점 조회 결과');
      const head = document.createElement('thead');
      const headingRow = document.createElement('tr');
      ['패키지', '정확한 설치 버전', '조회 상태', '출처', '패키지 조회 시각', '확인된 취약점'].forEach((heading) => {
        const cell = appendText(headingRow, 'th', heading);
        cell.setAttribute('scope', 'col');
      });
      head.appendChild(headingRow);
      table.appendChild(head);

      const body = document.createElement('tbody');
      packages.forEach((pkg) => {
        const item = pkg && typeof pkg === 'object' && !Array.isArray(pkg) ? pkg : {};
        const name = cleanText(item.name, 214);
        const exactVersion = isExactVersion(item.version) ? item.version : '';
        const findings = Array.isArray(item.vulnerabilities) ? item.vulnerabilities : [];
        const packageStatus = Object.hasOwn(packageStatusLabels, item.status)
          ? item.status
          : 'unverifiable';

        const row = document.createElement('tr');
        row.setAttribute('data-student-package-name', name);
        row.setAttribute('data-student-package-version', exactVersion);

        appendText(row, 'td', name || '패키지 이름 확인 불가');
        appendText(
          row,
          'td',
          exactVersion || '정확한 설치 버전 확인 불가(범위·누락 값은 설치 버전으로 취급하지 않음)'
        );

        let packageStatusText = packageStatusLabels[packageStatus];
        if (findings.length > 0 && (packageStatus === 'unverifiable' || scanStatus === 'partial')) {
          packageStatusText = '일부 확인·전체 조회 확인 불가 · 확인된 취약점 ID 유지';
        } else if (findings.length > 0 && packageStatus === 'none_found') {
          packageStatusText = '응답 상태 불일치 · 확인된 취약점 ID 유지';
        } else if (findings.length === 0 && packageStatus === 'known_vulnerabilities') {
          packageStatusText = '알려진 항목 있음 · 취약점 ID 확인 불가';
        }
        appendText(row, 'td', packageStatusText);
        appendText(row, 'td', displayValue(item.source));
        appendText(row, 'td', displayValue(item.checkedAt));

        const findingsCell = document.createElement('td');
        if (findings.length === 0) {
          appendText(findingsCell, 'p', packageStatus === 'none_found'
            ? '조회 범위에서 확인된 취약점 ID 없음(안전 보장 아님)'
            : '확인된 취약점 ID가 없습니다. 조회 확인 불가일 수 있습니다.');
        } else {
          const findingsList = document.createElement('ul');
          findings.forEach((finding) => {
            const entry = finding && typeof finding === 'object' && !Array.isArray(finding)
              ? finding
              : {};
            const findingId = cleanText(entry.id, 160) || '취약점 ID 확인 불가';
            const modified = displayValue(entry.modified, '수정 시각 확인 불가');
            appendText(findingsList, 'li', findingId + ' — 수정 시각: ' + modified);
          });
          findingsCell.appendChild(findingsList);
        }
        row.appendChild(findingsCell);
        body.appendChild(row);
      });
      table.appendChild(body);

      const tableControls = document.createElement('div');
      const tableLabel = document.createElement('label');
      tableLabel.htmlFor = 'student-vulnerabilities-table-toggle';
      tableLabel.textContent = '패키지 상세 표';
      tableControls.appendChild(tableLabel);

      const tableButton = document.createElement('button');
      tableButton.type = 'button';
      tableButton.id = 'student-vulnerabilities-table-toggle';
      tableButton.textContent = '패키지 표 접기';
      tableButton.setAttribute('aria-controls', 'student-vulnerabilities-table');
      tableButton.setAttribute('aria-expanded', 'true');
      table.setAttribute('id', 'student-vulnerabilities-table');
      tableButton.addEventListener('click', () => {
        table.hidden = !table.hidden;
        const expanded = !table.hidden;
        tableButton.setAttribute('aria-expanded', String(expanded));
        tableButton.textContent = expanded ? '패키지 표 접기' : '패키지 표 펼치기';
      });
      tableControls.appendChild(tableButton);
      root.appendChild(tableControls);
      root.appendChild(table);

      appendText(root, 'p', 'none_found은 OSV 조회 범위·조회 시점에서 알려진 항목을 찾지 못했다는 뜻이며, 취약점이 없거나 안전하다는 보장은 아닙니다.');
      if (scanStatus === 'partial') {
        appendText(root, 'p', '일부 조회 실패 상태입니다. 다시 조회하려면 제공 화면의 취약점 조회 기능을 직접 사용하세요.');
      }
      return root;
    },
    renderAiConnection({ status, mode, data, error, checkedAt, explanationAccepted } = {}) {
      const root = document.createElement('section');
      const appendText = (tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
        return element;
      };
      const modeLabels = {
        connected: '연결됨',
        demo: '예제 데이터(demo) · 실제 연결 아님',
        disconnected: '연결 없음',
        unknown: '연결 상태 확인 불가',
      };
      const currentMode =
        typeof mode === 'string' && Object.hasOwn(modeLabels, mode) ? mode : 'unknown';

      const errorGuidance = {
        ON_AI_PROVISIONING_PENDING: '학생 앱 이용 권한의 발급·연결을 준비 중입니다. 학생의 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 발급 상태를 확인해 주세요.',
        ON_AI_AUTHORIZATION_CHANGED: '점검 중 AI 이용 권한이 변경되었습니다. 학생의 잘못으로 판단하지 말고 담당자에게 현재 권한을 확인해 주세요.',
        WB_CLCO_AUTH_REQUIRED: '앱 전용 인증을 확인할 수 없습니다. 계정 연결 상태와 앱 권한을 담당자에게 확인해 주세요.',
        WB_CLCO_ACCESS_BLOCKED: '학생 앱의 AI 이용이 제한되어 있습니다. 운영 중지 상태와 이용 권한을 담당자에게 확인해 주세요.',
        WB_CLCO_COHORT_BUDGET_EXHAUSTED: '반의 AI 사용량이 소진되었습니다. 담당자에게 사용량 상태를 확인해 주세요.',
        WB_CLCO_LIMIT_REACHED: 'AI 이용 한도에 도달했습니다. 담당자에게 이용 한도를 확인해 주세요.',
        WB_CLCO_RATE_LIMITED: '요청이 일시적으로 제한되었습니다. 잠시 뒤 위쪽 현재 API 연결 점검 버튼을 직접 눌러 다시 점검해 주세요.',
        WB_CLCO_SESSION_CLOSED: '현재 AI 이용 시간이 아닙니다. 정해진 이용 시간을 담당자에게 확인해 주세요.',
        WB_CLCO_TIMEOUT: 'AI 연결 점검 시간이 초과되었습니다. 잠시 뒤 위쪽 현재 API 연결 점검 버튼을 직접 눌러 다시 점검해 주세요.',
        REQUEST_TIMEOUT: 'AI 연결 점검 시간이 초과되었습니다. 잠시 뒤 위쪽 현재 API 연결 점검 버튼을 직접 눌러 다시 점검해 주세요.',
        ENGINE_TIMEOUT: '기존 서버의 확인 시간이 초과되었습니다. 잠시 뒤 위쪽 현재 API 연결 점검 버튼을 직접 눌러 다시 점검해 주세요.',
        TIMEOUT: 'AI 연결 점검 시간이 초과되었습니다. 잠시 뒤 위쪽 현재 API 연결 점검 버튼을 직접 눌러 다시 점검해 주세요.',
        WB_CLCO_CANCELLED: 'AI 연결 점검이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        CANCELLED: 'AI 연결 점검이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        REQUEST_CANCELLED: 'AI 연결 점검이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        MODEL_NOT_CONFIGURED: '서버에 사용할 AI 모델이 설정되지 않았습니다. 담당자에게 모델 설정을 확인해 주세요.',
        ON_AI_MODEL_LIST_EMPTY: '현재 앱 권한으로 사용할 수 있는 AI 모델이 없습니다. 담당자에게 모델 허용 설정을 확인해 주세요.',
        SUBJECT_SCOPE_UNVERIFIED: '현재 로그인과 프로젝트의 연결을 확인할 수 없습니다. 담당자에게 계정 연결 상태를 확인해 주세요.',
        ON_AI_INVALID_INPUT: 'AI 점검에 필요한 입력을 확인할 수 없습니다. 점검 자료를 다시 확인해 주세요.',
        ON_AI_INVALID_OUTPUT: 'AI 서비스의 응답 형식을 확인할 수 없습니다. 담당자에게 서비스 상태를 확인해 주세요.',
        AI_REQUEST_UNVERIFIED: 'AI 연결 또는 응답을 확인할 수 없습니다. 담당자에게 연결 상태를 확인해 주세요.',
      };
      const rawCode = typeof error?.code === 'string' ? error.code : '';
      const errorCode = Object.hasOwn(errorGuidance, rawCode) ? rawCode : 'AI_REQUEST_UNVERIFIED';

      appendText('h3', 'AI 연결 점검');

      if (status === 'idle') {
        appendText('p', 'AI 연결 점검 전');
        appendText('p', '계정 연결을 다시 시작한 경우 이전 점검 결과는 표시하지 않습니다.');
        appendText('p', '다시 점검하려면 위쪽 현재 API 연결 점검 버튼을 직접 누르세요. 자동 재점검은 하지 않습니다.');
      } else if (status === 'loading') {
        appendText('p', 'AI 연결 점검 중');
        appendText('p', '요청을 취소하려면 제공 화면의 취소 버튼을 직접 누르세요.');
      } else if (status === 'ok') {
        const validResult =
          data?.transportChecked === true
          && ['test', 'verified'].includes(data?.audienceAuthorization)
          && Number.isSafeInteger(data?.modelCount)
          && data.modelCount >= 0;

        if (!validResult) {
          appendText('p', 'AI 연결 점검 결과를 확인할 수 없습니다.');
          appendText('p', '검증된 점검 결과가 아니므로 연결 성공으로 간주하지 않습니다.');
          return root;
        }

        appendText(
          'p',
          data.audienceAuthorization === 'test'
            ? '시험 연결 점검(test)'
            : '앱 권한 확인 후 점검(verified)'
        );
        appendText('p', `연결 상태: ${modeLabels[currentMode]}`);
        appendText('p', `응답 모델 수: ${data.modelCount}`);
        appendText(
          'p',
          `확인 시각: ${typeof checkedAt === 'string' && checkedAt.trim() ? checkedAt : '확인 불가'}`
        );

        if (data.modelCount === 0) {
          appendText('p', '사용 가능한 모델이 확인되지 않았습니다. 담당자에게 모델 허용 설정을 확인해 주세요.');
        }
        appendText('p', '이 점검은 연결과 모델 응답만 확인했습니다. 사건 설명은 아직 실행하지 않았습니다.');
        appendText('p', '사건 설명 결과는 보안 기록에서 별도로 요청하고 확인해야 합니다.');
      } else if (status === 'error') {
        const rawMessage = typeof error?.message === 'string' ? error.message : '';
        const safeMessage = rawMessage
          .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, '[비밀키 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*)["']?[^\s,;"']+/gi, '$1[비밀값 숨김]')
          .replace(/Bearer\s+[^\s,;]+/gi, 'Bearer [비밀값 숨김]')
          .replace(/\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\b/gi, '[비밀값 숨김]')
          .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[비밀값 숨김]')
          .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[비밀값 숨김]')
          .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[토큰 숨김]')
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
          .slice(0, 500);
        appendText('p', 'AI 연결 점검 실패');
        appendText('p', '오류 코드: ' + errorCode);
        appendText('p', '안전한 오류 안내: ' + errorGuidance[errorCode]);
        appendText('p', '오류 설명(비밀값 마스킹): ' + (safeMessage || '세부 오류 정보가 없습니다.'));
        appendText('p', '원문 오류나 인증 비밀은 화면에 표시하지 않습니다.');
        appendText('p', '자동 재점검은 하지 않습니다. 다시 점검하려면 위쪽 현재 API 연결 점검 버튼을 직접 누르세요.');
      } else {
        appendText('p', 'AI 연결 점검 상태를 확인할 수 없습니다.');
        appendText('p', '허용되었거나 정상 연결된 것으로 간주하지 마세요.');
      }

      return root;
    },
    renderExplanation({ event, explanation, checkedAt } = {}) {
      const root = document.createElement('section');
      root.removeAttribute('data-student-explanation-event');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = String(value);
        parent.appendChild(element);
        return element;
      };
      const safeEventId = (value) =>
        typeof value === 'string'
        && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(value);
      const containsSecret = (value) =>
        typeof value !== 'string'
        || /(?:Bearer\s+\S+|sk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*\S+)/i.test(value);
      const safeText = (value, maxLength = 1500) =>
        typeof value === 'string'
        && value.trim() !== ''
        && value.length <= maxLength
        && !containsSecret(value)
        && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);

      const statusLabel = document.createElement('label');
      statusLabel.htmlFor = 'student-explanation-status';
      statusLabel.textContent = '설명 상태';
      root.appendChild(statusLabel);
      const statusOutput = document.createElement('output');
      statusOutput.id = 'student-explanation-status';
      statusOutput.setAttribute('aria-live', 'polite');
      root.appendChild(statusOutput);
      const setStatus = (value) => {
        statusOutput.textContent = value;
      };

      const errorGuidance = {
        ON_AI_PROVISIONING_PENDING: '학생 앱 이용 권한의 발급·연결을 준비 중입니다. 학생의 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 발급 상태를 확인해 주세요.',
        ON_AI_AUTHORIZATION_CHANGED: 'AI 이용 권한이 변경되었습니다. 담당자에게 현재 권한을 확인해 주세요.',
        WB_CLCO_AUTH_REQUIRED: '앱 전용 인증을 확인할 수 없습니다. 담당자에게 계정 연결과 앱 권한을 확인해 주세요.',
        WB_CLCO_ACCESS_BLOCKED: '학생 앱의 AI 이용이 제한되어 있습니다. 운영 중지 상태와 이용 권한을 담당자에게 확인해 주세요.',
        WB_CLCO_COHORT_BUDGET_EXHAUSTED: '반의 AI 사용량이 소진되었습니다. 담당자에게 확인해 주세요.',
        WB_CLCO_LIMIT_REACHED: 'AI 이용 한도에 도달했습니다. 담당자에게 확인해 주세요.',
        WB_CLCO_RATE_LIMITED: 'AI 요청이 일시적으로 제한되었습니다. 잠시 뒤 직접 다시 요청해 주세요.',
        WB_CLCO_SESSION_CLOSED: '현재 AI 이용 시간이 아닙니다. 이용 시간을 담당자에게 확인해 주세요.',
        WB_CLCO_TIMEOUT: 'AI 설명 요청 시간이 초과되었습니다. 잠시 뒤 직접 다시 요청해 주세요.',
        REQUEST_TIMEOUT: 'AI 설명 요청 시간이 초과되었습니다. 잠시 뒤 직접 다시 요청해 주세요.',
        ENGINE_TIMEOUT: '기존 서버의 응답 시간이 초과되었습니다. 잠시 뒤 직접 다시 요청해 주세요.',
        TIMEOUT: 'AI 설명 요청 시간이 초과되었습니다. 잠시 뒤 직접 다시 요청해 주세요.',
        WB_CLCO_CANCELLED: 'AI 설명 요청이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        CANCELLED: 'AI 설명 요청이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        REQUEST_CANCELLED: 'AI 설명 요청이 취소되었습니다. 이전 결과는 현재 결과가 아닙니다.',
        MODEL_NOT_CONFIGURED: '서버에 사용할 AI 모델이 설정되지 않았습니다. 담당자에게 확인해 주세요.',
        ON_AI_MODEL_LIST_EMPTY: '현재 앱 권한으로 사용할 수 있는 AI 모델이 없습니다. 담당자에게 모델 허용 설정을 확인해 주세요.',
        SUBJECT_SCOPE_UNVERIFIED: '현재 로그인과 사건·프로젝트의 연결을 확인할 수 없습니다. 담당자에게 확인해 주세요.',
        ON_AI_INVALID_INPUT: 'AI 설명에 필요한 사건 근거·규칙을 확인할 수 없습니다.',
        ON_AI_INVALID_OUTPUT: 'AI 설명의 응답 형식이나 근거를 확인할 수 없습니다.',
        EVENT_NOT_FOUND: '현재 사용자 범위의 기록에서 사건을 확인할 수 없습니다. 기록 목록을 다시 확인해 주세요.',
        AI_REQUEST_UNVERIFIED: 'AI 설명 결과를 확인할 수 없습니다. 담당자에게 연결 상태를 확인해 주세요.',
        INSUFFICIENT_EVIDENCE: 'AI 설명에 사용할 근거가 부족합니다.',
        UNKNOWN_EVIDENCE: 'AI가 제시한 근거 ID를 현재 기록에서 찾을 수 없습니다.',
        EVIDENCE_MISMATCH: '근거 ID 또는 근거 내용이 현재 기록과 일치하지 않습니다.',
        WRONG_EVENT: '근거가 다른 사건에 속하거나 현재 선택한 사건과 일치하지 않습니다.',
        EVENT_MISMATCH: '현재 선택한 사건과 설명의 근거가 일치하지 않습니다.',
        AI_ACTION_ALREADY_EXECUTED: 'AI 응답에 조치가 이미 실행되었다는 주장이 포함되어 있습니다.',
        HUMAN_CONFIRMATION_REQUIRED: '사람의 확인이 필요하다는 조건을 확인할 수 없습니다.',
        PROPOSAL_ACTION_UNSUPPORTED: 'AI가 제안한 조치가 현재 기록의 지원 조치와 일치하지 않습니다.',
      };

      const safeErrorMessage = (value) => {
        if (typeof value !== 'string' || value.trim() === '') return '세부 오류 메시지가 없습니다.';
        return value
          .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, '[비밀키 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*)["']?[^\s,;"']+/gi, '$1[비밀값 숨김]')
          .replace(/Bearer\s+[^\s,;]+/gi, 'Bearer [비밀값 숨김]')
          .replace(/\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\b/gi, '[비밀값 숨김]')
          .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[비밀값 숨김]')
          .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[비밀값 숨김]')
          .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[토큰 숨김]')
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
          .slice(0, 500);
      };
      const safeErrorCode = (value) =>
        typeof value === 'string'
        && /^[A-Za-z0-9_.:-]{1,80}$/.test(value)
        && !containsSecret(value)
          ? value
          : 'AI_REQUEST_UNVERIFIED';

      const failureReason = (code, message = '') => {
        const combined = code + ' ' + message;
        if (/EXECUTED|ALREADY_EXECUT/i.test(combined)) {
          return 'AI가 조치를 이미 실행했다고 응답하여 설명 결과를 사용할 수 없습니다.';
        }
        if (/INSUFFICIENT_EVIDENCE|NO_EVIDENCE|근거\s*부족/i.test(combined)) {
          return '근거 부족: 설명에 필요한 근거가 없거나 충분하지 않습니다.';
        }
        if (/WRONG_EVENT|EVENT_MISMATCH|EVENT_ID_MISMATCH|EVENT_NOT_FOUND|다른\s*사건/i.test(combined)) {
          return '사건 불일치: 현재 선택한 기록과 설명의 대상 또는 근거가 일치하지 않습니다.';
        }
        if (/UNKNOWN_EVIDENCE|EVIDENCE_MISMATCH|EVIDENCE_NOT_FOUND|근거.*(불일치|찾을 수 없|없습니다)/i.test(combined)) {
          return '근거 불일치: 제시된 근거 ID를 현재 기록의 근거와 연결할 수 없습니다.';
        }
        return 'AI 설명 응답을 검증하지 못했습니다. 근거와 현재 기록의 일치 여부를 확인할 수 없습니다.';
      };

      const renderFailure = (code, reason, message) => {
        root.removeAttribute('data-student-explanation-event');
        setStatus('실패');
        appendText(root, 'p', 'AI 설명 실패: ' + reason);
        appendText(root, 'p', '오류 코드: ' + code);
        appendText(
          root,
          'p',
          '안전한 오류 안내: ' + (errorGuidance[code] || 'AI 설명 결과를 검증하지 못했습니다. 담당자에게 확인해 주세요.')
        );
        appendText(root, 'p', '오류 메시지(비밀값 마스킹): ' + (message || '세부 오류 메시지가 없습니다.'));
        appendText(root, 'p', 'AI가 이미 실행했다고 응답한 설명은 쓸 수 없습니다.');
        appendText(root, 'p', '기록은 그대로입니다. AI 설명 실패가 보안 기록이나 접속 판정을 변경하지 않습니다.');
      };

      appendText(root, 'h3', 'AI 사건 설명');
      const status = explanation?.status;

      // 오류는 event가 null이어도 먼저 표시해야 한다.
      if (status === 'error') {
        const code = safeErrorCode(explanation?.error?.code);
        const message = safeErrorMessage(explanation?.error?.message);
        renderFailure(code, failureReason(code, message), message);
        return root;
      }

      if (!event) {
        setStatus('기록 선택 필요');
        appendText(root, 'p', '보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }

      if (status === 'loading') {
        setStatus('설명 요청 중');
        appendText(root, 'p', '설명 요청 중');
        appendText(root, 'p', '요청을 취소하려면 제공 화면의 취소 버튼을 직접 누르세요.');
        return root;
      }

      if (status !== 'ok') {
        setStatus(status === 'idle' ? '요청 전' : '확인 불가');
        appendText(root, 'p', status === 'idle' ? 'AI 설명 요청 전입니다.' : 'AI 설명 상태를 확인할 수 없습니다.');
        appendText(root, 'p', '기록은 그대로입니다.');
        return root;
      }

      const data = explanation?.data;
      if (!safeEventId(event?.id)) {
        renderFailure('WRONG_EVENT', failureReason('WRONG_EVENT'), '선택한 보안 기록의 사건 ID를 확인할 수 없습니다.');
        return root;
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        renderFailure('ON_AI_INVALID_OUTPUT', failureReason('ON_AI_INVALID_OUTPUT'), 'AI 설명 자료가 올바른 객체 형식이 아닙니다.');
        return root;
      }
      if (!safeText(data.summary, 1500)) {
        renderFailure('ON_AI_INVALID_OUTPUT', failureReason('ON_AI_INVALID_OUTPUT'), 'AI 설명 요약이 비어 있거나 안전한 형식이 아닙니다.');
        return root;
      }
      if (data.executed === true) {
        renderFailure('AI_ACTION_ALREADY_EXECUTED', failureReason('AI_ACTION_ALREADY_EXECUTED'), 'AI 응답에 executed=true가 포함되어 있습니다.');
        return root;
      }
      if (data.executed !== false || data.requiresHumanConfirmation !== true) {
        const code = data.requiresHumanConfirmation !== true ? 'HUMAN_CONFIRMATION_REQUIRED' : 'ON_AI_INVALID_OUTPUT';
        renderFailure(code, failureReason(code), '사람 확인 필요 및 미실행 조건을 검증하지 못했습니다.');
        return root;
      }

      if (!Array.isArray(event.evidence)) {
        renderFailure('ON_AI_INVALID_INPUT', failureReason('ON_AI_INVALID_INPUT'), '현재 기록의 근거 목록을 확인할 수 없습니다.');
        return root;
      }
      const evidenceById = new Map();
      let duplicateEvidenceId = false;
      event.evidence.forEach((entry) => {
        if (!safeEventId(entry?.id)) return;
        if (evidenceById.has(entry.id)) {
          duplicateEvidenceId = true;
          return;
        }
        evidenceById.set(entry.id, entry);
      });
      if (duplicateEvidenceId) {
        renderFailure('EVIDENCE_MISMATCH', failureReason('EVIDENCE_MISMATCH'), '현재 기록에 중복된 근거 ID가 있어 안전하게 연결할 수 없습니다.');
        return root;
      }

      const resolveEvidenceIds = (ids) => {
        if (!Array.isArray(ids) || ids.length === 0) {
          return { ok: false, code: 'INSUFFICIENT_EVIDENCE', entries: [] };
        }
        const entries = [];
        for (const id of ids) {
          const evidence = safeEventId(id) ? evidenceById.get(id) : null;
          if (!evidence) {
            return { ok: false, code: 'UNKNOWN_EVIDENCE', entries: [] };
          }
          if (!safeText(evidence.text, 500)) {
            return { ok: false, code: 'EVIDENCE_MISMATCH', entries: [] };
          }
          entries.push(evidence);
        }
        return { ok: true, entries };
      };

      const resolvedEvidence = resolveEvidenceIds(data.evidenceIds);
      if (!resolvedEvidence.ok) {
        const code = resolvedEvidence.code;
        const reason = failureReason(code);
        renderFailure(code, reason, 'AI가 제시한 근거 ID를 현재 선택한 기록의 근거와 대조하지 못했습니다.');
        return root;
      }

      if (!Array.isArray(data.proposals) || data.proposals.length > 3) {
        renderFailure('ON_AI_INVALID_OUTPUT', failureReason('ON_AI_INVALID_OUTPUT'), '제안 목록의 형식이나 개수가 올바르지 않습니다.');
        return root;
      }

      const supportedActions = Array.isArray(event.supportedActions)
        ? event.supportedActions.filter((action) => typeof action === 'string' && action.trim() !== '')
        : [];
      const proposals = [];
      for (const proposal of data.proposals) {
        if (!proposal || typeof proposal !== 'object' || Array.isArray(proposal)) {
          renderFailure('ON_AI_INVALID_OUTPUT', failureReason('ON_AI_INVALID_OUTPUT'), '제안 항목의 형식이 올바르지 않습니다.');
          return root;
        }
        if (!safeText(proposal.action, 80) || !supportedActions.includes(proposal.action)) {
          renderFailure('PROPOSAL_ACTION_UNSUPPORTED', failureReason('PROPOSAL_ACTION_UNSUPPORTED'), '제안 조치가 현재 기록의 지원 조치와 일치하지 않습니다.');
          return root;
        }
        if (!safeText(proposal.reason, 500)) {
          renderFailure('ON_AI_INVALID_OUTPUT', failureReason('ON_AI_INVALID_OUTPUT'), '제안 이유가 비어 있거나 안전한 형식이 아닙니다.');
          return root;
        }
        const proposalEvidence = resolveEvidenceIds(proposal.evidenceIds);
        if (!proposalEvidence.ok) {
          const code = proposalEvidence.code;
          renderFailure(code, failureReason(code), '제안에 연결된 근거 ID를 현재 선택한 기록에서 확인할 수 없습니다.');
          return root;
        }
        proposals.push({
          action: proposal.action,
          reason: proposal.reason,
          evidence: proposalEvidence.entries,
        });
      }

      // 검증이 모두 끝난 성공 결과에만 현재 사건 ID를 붙인다.
      root.setAttribute('data-student-explanation-event', event.id);
      setStatus('설명 완료(참고용)');
      appendText(root, 'h4', 'AI 설명(참고용)');
      appendText(root, 'p', '사건 ID: ' + event.id);
      appendText(root, 'p', data.summary);
      if (
        typeof checkedAt === 'string'
        && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(checkedAt)
        && Number.isFinite(Date.parse(checkedAt))
        && !containsSecret(checkedAt)
      ) {
        appendText(root, 'p', '확인 시각: ' + checkedAt);
      }
      appendText(root, 'p', '사실 판단은 원본 보안 기록과 근거를 기준으로 하세요.');

      const details = document.createElement('section');
      details.id = 'student-explanation-details';
      const detailsButton = document.createElement('button');
      detailsButton.type = 'button';
      detailsButton.textContent = '근거·상태 상세 접기';
      detailsButton.setAttribute('aria-controls', details.id);
      detailsButton.setAttribute('aria-expanded', 'true');
      detailsButton.addEventListener('click', () => {
        details.hidden = !details.hidden;
        const expanded = !details.hidden;
        detailsButton.setAttribute('aria-expanded', String(expanded));
        detailsButton.textContent = expanded ? '근거·상태 상세 접기' : '근거·상태 상세 펼치기';
      });
      root.appendChild(detailsButton);
      root.appendChild(details);

      appendText(details, 'h5', '근거');
      const evidenceList = document.createElement('ul');
      resolvedEvidence.entries.forEach((entry) => {
        appendText(evidenceList, 'li', entry.id + ' — ' + entry.text);
      });
      details.appendChild(evidenceList);

      appendText(details, 'h5', '적용 규칙');
      if (Array.isArray(event.rules) && event.rules.length > 0) {
        const rulesList = document.createElement('ul');
        event.rules.forEach((rule) => {
          appendText(
            rulesList,
            'li',
            (typeof rule?.id === 'string' ? rule.id : '확인 불가')
              + ' — '
              + (typeof rule?.text === 'string' ? rule.text : '확인 불가')
          );
        });
        details.appendChild(rulesList);
      } else {
        appendText(details, 'p', '적용 규칙이 없습니다.');
      }

      appendText(details, 'h5', '확인 불가 상태');
      const state = event.state && typeof event.state === 'object' ? event.state : {};
      const unknownStates = [
        ['접속', state.access],
        ['세션', state.session],
        ['기기', state.device],
      ].filter(([, value]) => value === 'unknown');
      if (unknownStates.length === 0) {
        appendText(details, 'p', '없음');
      } else {
        const unknownList = document.createElement('ul');
        unknownStates.forEach(([label]) => {
          appendText(unknownList, 'li', label + ': 확인 불가(unknown)');
        });
        details.appendChild(unknownList);
      }

      appendText(details, 'h5', '조치 제안');
      if (proposals.length === 0) {
        if (supportedActions.length === 0) {
          appendText(details, 'p', '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상)');
        } else {
          appendText(details, 'p', 'AI가 제안한 조치가 없습니다.');
        }
      } else {
        proposals.forEach((proposal, index) => {
          appendText(details, 'p', '제안 ' + (index + 1) + ': ' + proposal.action);
          appendText(details, 'p', '이유: ' + proposal.reason);
          const proposalEvidenceList = document.createElement('ul');
          proposal.evidence.forEach((entry) => {
            appendText(proposalEvidenceList, 'li', entry.id + ' — ' + entry.text);
          });
          details.appendChild(proposalEvidenceList);
          appendText(details, 'p', '사람 확인이 필요하며 실행되지 않았습니다.');
        });
      }

      appendText(details, 'p', '이 화면은 보안 조치를 실행하지 않습니다.');
      return root;
    },
    renderAction({
      status,
      event,
      actionId,
      target,
      receipt,
      observation,
      message,
      confirmationExpiresAt,
      error,
    } = {}) {
      // 매 호출마다 새 DOM을 만들며, 이전 입력의 식별자·요청·결과를 재사용하지 않는다.
      const root = document.createElement('section');
      root.removeAttribute('data-student-action-event');
      root.removeAttribute('data-student-action-request');

      const appendText = (parent, tag, value) => {
        const element = document.createElement(tag);
        element.textContent = String(value);
        parent.appendChild(element);
        return element;
      };
      const isRecord = (value) =>
        value !== null && typeof value === 'object' && !Array.isArray(value);
      const isSafeId = (value) =>
        typeof value === 'string'
        && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
      const isSafeRequestId = (value) =>
        typeof value === 'string'
        && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(value);
      const isSafeTime = (value) =>
        typeof value === 'string'
        && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
        && Number.isFinite(Date.parse(value));
      const safeMessage = (value) => {
        if (typeof value !== 'string' || value.trim() === '') return '';
        return value
          .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, '[비밀키 숨김]')
          .replace(/Bearer\s+[^\s,;]+/gi, 'Bearer [비밀값 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*)["']?[^\s,;"']+/gi, '$1[비밀값 숨김]')
          .replace(/\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\b/gi, '[비밀값 숨김]')
          .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[비밀값 숨김]')
          .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[비밀값 숨김]')
          .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[토큰 숨김]')
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
          .slice(0, 500);
      };
      const safeErrorCode = (value) =>
        typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,100}$/.test(value)
          ? value
          : 'ACTION_RESULT_UNVERIFIED';
      const appendField = (parent, label, value, validator = isSafeId) => {
        if (!validator(value)) return false;
        appendText(parent, 'p', label + ': ' + value);
        return true;
      };

      const statusLabels = {
        idle: '아직 미실행(idle)',
        loading: '조치 준비 또는 결과 조회 중(loading)',
        prepared: '준비됨·미실행(prepared)',
        executing: '서버에 전달 중(executing)',
        pending: '서버 접수·처리 중(pending)',
        succeeded: '효과 확인(succeeded)',
        denied: '거절(denied)',
        failed: '실패(failed)',
        unknown: '결과 불명(unknown)',
        error: '요청 처리 안 됨(error)',
        expired: '확인 기한 지남(expired)',
      };
      const knownStatuses = Object.keys(statusLabels);
      const requestedStatus = typeof status === 'string' && knownStatuses.includes(status)
        ? status
        : 'unknown';
      let visibleStatus = requestedStatus;
      let bindingWarning = '';

      appendText(root, 'h3', '보안 조치 결과');
      const statusLabel = document.createElement('label');
      statusLabel.htmlFor = 'student-action-status';
      statusLabel.textContent = '현재 조치 상태';
      root.appendChild(statusLabel);
      const statusOutput = document.createElement('output');
      statusOutput.id = 'student-action-status';
      statusOutput.setAttribute('aria-live', 'polite');
      root.appendChild(statusOutput);

      const setStatus = (value) => {
        statusOutput.textContent = value;
      };

      const currentEventId = event?.id;
      const currentActionId = actionId;
      const receiptObject = isRecord(receipt) ? receipt : null;
      const hasCurrentIntent =
        isSafeId(currentEventId) && isSafeId(currentActionId);
      const receiptHasConflictingIntent = Boolean(
        receiptObject
        && (
          (receiptObject.eventId != null && receiptObject.eventId !== currentEventId)
          || (receiptObject.actionId != null && receiptObject.actionId !== currentActionId)
        )
      );
      const receiptIntentMatches = Boolean(
        hasCurrentIntent
        && receiptObject
        && receiptObject.eventId === currentEventId
        && receiptObject.actionId === currentActionId
        && isSafeRequestId(receiptObject.requestId)
      );
      const receiptMatchesIntent = Boolean(
        receiptIntentMatches
        && isSafeId(receiptObject.receiptId)
        && Number.isSafeInteger(receiptObject.version)
        && receiptObject.version > 0
        && typeof receiptObject.replayed === 'boolean'
        && receiptObject.status === requestedStatus
      );
      const targetIsValid = Boolean(
        isRecord(target)
        && isSafeId(target.id)
        && Number.isSafeInteger(target.generation)
        && target.generation > 0
      );

      // 다른 사건·조치의 영수증은 현재 의도의 결과로 표시하지 않는다.
      if (receiptHasConflictingIntent) {
        visibleStatus = 'unknown';
        bindingWarning = '영수증의 사건 ID 또는 조치 ID가 현재 선택한 의도와 다릅니다. 이 결과를 현재 조치의 결과로 사용할 수 없습니다.';
      } else if (
        ['prepared', 'pending', 'succeeded', 'denied', 'failed'].includes(requestedStatus)
        && !receiptMatchesIntent
      ) {
        visibleStatus = 'unknown';
        bindingWarning = '영수증을 현재 사건·조치·요청에 연결할 수 없습니다. 서버 결과를 확정하지 않습니다.';
      } else if (requestedStatus === 'prepared' && !targetIsValid) {
        visibleStatus = 'unknown';
        bindingWarning = '준비된 실제 대상 또는 대상 세대를 확인할 수 없습니다.';
      } else if (
        requestedStatus === 'succeeded'
        && observation?.effectApplied !== true
      ) {
        visibleStatus = 'unknown';
        bindingWarning = '서버 성공 상태만으로는 효과를 확인할 수 없습니다. 실제 효과 관측이 필요합니다.';
      } else if (receiptObject?.superseded === true) {
        visibleStatus = 'unknown';
        bindingWarning = '이 영수증은 이전 결과(superseded)입니다. 최신 결과로 간주하지 않습니다.';
      }

      setStatus(statusLabels[visibleStatus] || statusLabels.unknown);

      // 식별자는 현재 이벤트·조치와 충돌하지 않는 현재 요청에만 연결한다.
      if (receiptIntentMatches && !receiptHasConflictingIntent) {
        root.setAttribute('data-student-action-event', currentEventId);
        root.setAttribute('data-student-action-request', receiptObject.requestId);
      }

      appendField(root, '사건 ID', currentEventId);
      const evidenceIds = Array.isArray(event?.evidence)
        ? [...new Set(event.evidence.map((entry) => entry?.id).filter(isSafeId))]
        : [];
      if (evidenceIds.length > 0) {
        appendText(root, 'p', '근거 ID: ' + evidenceIds.join(', '));
      }
      appendField(root, '조치 ID', currentActionId);
      appendField(root, '실제 대상 ID', target?.id);
      if (Number.isSafeInteger(target?.generation) && target.generation > 0) {
        appendText(root, 'p', '대상 세대: ' + target.generation);
      }
      appendField(root, '요청 ID', receiptObject?.requestId, isSafeRequestId);
      appendField(root, '영수증 ID', receiptObject?.receiptId);
      if (Number.isSafeInteger(receiptObject?.version) && receiptObject.version > 0) {
        appendText(root, 'p', '영수증 버전: ' + receiptObject.version);
      }
      if (typeof receiptObject?.status === 'string' && /^[a-z_]{1,40}$/.test(receiptObject.status)) {
        appendText(root, 'p', '영수증 상태: ' + receiptObject.status);
      }
      if (typeof receiptObject?.replayed === 'boolean') {
        appendText(root, 'p', 'replayed: ' + receiptObject.replayed);
        appendText(
          root,
          'p',
          receiptObject.replayed
            ? '중복 방지: 기존 요청 식별자에 연결된 결과입니다. 새 조치 요청이 생성된 것이 아닙니다.'
            : '중복 방지 정보: 기존 요청 재생 여부가 false로 표시되었습니다.'
        );
      }
      if (bindingWarning) appendText(root, 'p', bindingWarning);

      if (visibleStatus === 'idle') {
        appendText(root, 'p', safeMessage(message) || '아직 조치를 요청하지 않았습니다.');
        appendText(root, 'p', '조치 제안 확인과 실행 여부 결정은 제공 화면의 절차를 사용하세요.');
      } else if (visibleStatus === 'loading') {
        appendText(root, 'p', safeMessage(message) || '조치 준비 또는 기존 요청의 결과를 조회하고 있습니다.');
        appendText(root, 'p', '이 상태는 완료가 아닙니다. 제공 화면의 상태 표시를 확인하세요.');
      } else if (visibleStatus === 'prepared') {
        if (isSafeTime(confirmationExpiresAt)) {
          appendText(root, 'p', '사람 확인 기한: ' + confirmationExpiresAt);
        } else {
          appendText(root, 'p', '사람 확인 기한: 확인 불가');
        }
        appendText(root, 'p', '아직 실행되지 않았습니다. 사람 확인은 제공 화면의 확인 버튼을 직접 사용하세요.');
        appendText(root, 'p', '이 학생 화면은 조치 버튼이나 확인 티켓을 만들지 않습니다.');
      } else if (visibleStatus === 'executing') {
        appendText(root, 'p', safeMessage(message) || '서버에 전달 중입니다.');
        appendText(root, 'p', '결과가 아직 확인되지 않았습니다(완료 아님). 완료 또는 효과 없음으로 단정하지 마세요.');
      } else if (visibleStatus === 'pending') {
        appendText(root, 'p', safeMessage(message) || '서버가 요청을 접수했으며 처리를 진행 중입니다.');
        appendText(root, 'p', '서버 접수(ACK)는 실제 효과가 아닙니다. 제공 화면의 결과 조회를 이용하세요.');
      } else if (visibleStatus === 'succeeded') {
        appendText(root, 'p', '관측 시각: ' + observation.observedAt);
        appendText(root, 'p', 'effectApplied: true');
        appendField(root, 'receiptId', receiptObject.receiptId);
      } else if (visibleStatus === 'denied') {
        appendText(root, 'p', safeMessage(message) || '서버가 요청을 거절했습니다. 상세 사유는 확인되지 않았습니다.');
      } else if (visibleStatus === 'failed') {
        appendText(root, 'p', safeMessage(message) || '서버가 요청 실패를 반환했습니다. 상세 사유는 확인되지 않았습니다.');
      } else if (visibleStatus === 'unknown') {
        appendText(root, 'p', '결과 불명(unknown)입니다. 성공이나 효과 없음으로 단정하지 마세요.');
        appendText(root, 'p', '제공 화면의 결과 조회 버튼으로 같은 요청의 최신 결과를 확인하세요. 새 조치를 중복 요청하지 마세요.');
        const safeUnknownMessage = safeMessage(message);
        if (safeUnknownMessage) appendText(root, 'p', safeUnknownMessage);
        if (requestedStatus !== 'unknown') {
          appendText(root, 'p', '원래 서버 상태 코드: ' + requestedStatus);
        }
        if (requestedStatus === 'succeeded' && observation?.effectApplied !== true) {
          appendText(root, 'p', '서버 상태값은 succeeded였지만 실제 효과 관측이 확인되지 않았으므로 성공으로 표시하지 않았습니다.');
        }
      } else if (visibleStatus === 'expired') {
        appendText(root, 'p', safeMessage(error?.message || message) || '사람 확인 기한이 지났습니다.');
        appendText(root, 'p', '이번 준비는 만료되었습니다. 새 조치 준비는 제공 화면의 절차를 통해 다시 시작하세요.');
      } else if (visibleStatus === 'error') {
        const code = safeErrorCode(error?.code);
        const errorMessage = safeMessage(error?.message || message);
        appendText(root, 'p', '오류 코드: ' + code);
        appendText(root, 'p', '안전한 오류 메시지: ' + (errorMessage || '세부 오류 정보가 없습니다.'));
        appendText(root, 'p', '이 화면은 요청을 재전송하거나 확인 티켓을 생성하지 않습니다.');
      }

      appendText(root, 'p', '이 학생 화면은 조치 상태를 읽기 전용으로 표시하며 보안 조치를 실행하지 않습니다.');
      return root;
    },
  };
}
