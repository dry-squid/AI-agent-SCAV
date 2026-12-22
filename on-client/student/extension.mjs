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
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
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
          .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\\s\\S]*?-----END [A-Z ]*PRIVATE KEY-----/gi, '[비밀키 숨김]')
          .replace(/Bearer\\s+[^\\s,;]+/gi, 'Bearer [비밀값 숨김]')
          .replace(/\\bsk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}\\b/gi, '[비밀값 숨김]')
          .replace(/\\bAIza[0-9A-Za-z_-]{20,}\\b/g, '[비밀값 숨김]')
          .replace(/\\bAKIA[0-9A-Z]{16}\\b/g, '[비밀값 숨김]')
          .replace(/\\beyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}\\b/g, '[토큰 숨김]')
          .replace(/((?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\\s*[:=]\\s*)["']?[^\\s,;"']+/gi, '$1[비밀값 숨김]')
          .replace(/[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]/g, ' ')
          .slice(0, 500);
        appendText('p', 'AI 연결 점검 실패');
        appendText('p', `오류 코드: ${errorCode}`);
        appendText('p', `안전한 오류 안내: ${errorGuidance[errorCode]}`);
        appendText('p', `오류 설명(비밀값 마스킹): ${safeMessage || '세부 오류 정보가 없습니다.'}`);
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
      const appendText = (tag, value) => {
        const element = document.createElement(tag);
        element.textContent = value;
        root.appendChild(element);
        return element;
      };
      const safeEventId = (value) =>
        typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(value);
      const containsSecret = (value) =>
        typeof value !== 'string'
        || /(?:Bearer\s+\S+|sk-(?:proj-|ant-|svcacct-)?[A-Za-z0-9_-]{8,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|authorization|password|비밀번호|token|토큰)\s*[:=]\s*\S+)/i.test(value);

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
      };

      const status = explanation?.status;
      appendText('h3', 'AI 사건 설명');

      if (!event && status !== 'error') {
        appendText('p', '보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }

      if (status === 'loading') {
        appendText('p', 'AI 설명 요청 중');
        appendText('p', '요청을 취소하려면 제공 화면의 취소 버튼을 직접 누르세요.');
        return root;
      }

      if (status === 'ok') {
        const eventId = event?.id;
        const summary = explanation?.data?.summary;
        if (!safeEventId(eventId) || typeof summary !== 'string' || summary.trim() === '' || summary.length > 1500 || containsSecret(summary)) {
          appendText('p', 'AI 설명 결과를 확인할 수 없습니다. 사건 ID 또는 요약이 안전한 형식이 아닙니다.');
          appendText('p', '기록은 그대로 유지됩니다.');
          return root;
        }

        root.setAttribute('data-student-explanation-event', eventId);
        appendText('h4', 'AI 설명(참고용)');
        appendText('p', `사건 ID: ${eventId}`);
        appendText('p', summary);
        if (typeof checkedAt === 'string' && /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,9})?(?:Z|[+-]\\d{2}:\\d{2})$/.test(checkedAt) && Number.isFinite(Date.parse(checkedAt)) && !containsSecret(checkedAt)) {
          appendText('p', `확인 시각: ${checkedAt}`);
        }
        appendText('p', '이 내용은 선택한 기록에 대한 AI 해석입니다. 사실 판단은 원본 근거와 기록 상태를 기준으로 하세요.');
        return root;
      }

      if (status === 'error') {
        const rawCode = typeof explanation?.error?.code === 'string' ? explanation.error.code : '';
        const errorCode = Object.hasOwn(errorGuidance, rawCode) ? rawCode : 'AI_REQUEST_UNVERIFIED';
        appendText('p', 'AI 설명 실패');
        appendText('p', `오류 코드: ${errorCode}`);
        appendText('p', `안전한 오류 안내: ${errorGuidance[errorCode]}`);
        appendText('p', '기록은 그대로 유지됩니다. AI 설명 실패가 접속 판정이나 보안 기록을 변경하지 않습니다.');
        return root;
      }

      appendText('p', status === 'idle' ? 'AI 설명 요청 전입니다.' : 'AI 설명 상태를 확인할 수 없습니다.');
      appendText('p', '기록은 그대로 유지됩니다.');
      return root;
    },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
