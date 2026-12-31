const REASONS = {
  permission_denied: '일반 사용자 권한으로 읽을 수 없습니다. 관리자 권한으로 재실행하지 않았습니다.',
  unsupported: '이 운영체제에서는 이 항목을 조회하지 않습니다.',
  timeout: '조회 시간이 초과됐습니다. 관리자 권한으로 재시도하지 않았습니다.',
  query_failed: '일반 사용자 권한의 조회 명령이 실패했습니다. 관리자 권한으로 재시도하지 않았습니다.',
  invalid_response: '조회 응답의 형식이나 값이 올바르지 않습니다.',
  invalid_sample: 'CPU 측정 구간의 값이 유효하지 않습니다.',
  cancelled: '조회가 취소됐습니다.'
};
const bytes = n => (n / 1024 ** 3).toFixed(1) + ' GiB';
const number = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const percent = n => number(n) && n <= 100;
const counter = n => Number.isSafeInteger(n) && n >= 0;
const dateText = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString('ko-KR') : '시각 확인 불가';
const reasonText = reason => REASONS[reason] ?? '이번 조회에서 값을 확인하지 못했습니다.';

export function pcMetricText(key, metric) {
  if ((!metric || metric.state !== 'ok') && !(key === 'events' && metric?.logs)) {
    return {text: '확인 불가', note: reasonText(metric?.reason) + (metric?.measuredAt ? '\\n조회 시각: ' + dateText(metric.measuredAt) : ''), state: 'unavailable', measuredAt: metric?.measuredAt};
  }
  let text = '', note = '', state = metric.state === 'partial' ? 'partial' : 'measured';
  if (key === 'cpu' && percent(metric.usagePercent)) {
    text = metric.usagePercent.toFixed(1) + '% 사용';
    note = '200ms 구간의 실제 CPU 실측값입니다.';
  } else if (key === 'memory' && number(metric.usedBytes) && number(metric.totalBytes) && metric.totalBytes > 0 && metric.usedBytes <= metric.totalBytes) {
    text = bytes(metric.usedBytes) + ' / ' + bytes(metric.totalBytes);
    note = '사용 메모리 / 전체 메모리';
  } else if (key === 'disk' && number(metric.freeBytes) && number(metric.totalBytes) && metric.totalBytes > 0 && metric.freeBytes <= metric.totalBytes) {
    text = bytes(metric.freeBytes) + ' 여유 / ' + bytes(metric.totalBytes);
    note = '앱이 위치한 파일시스템의 여유 공간 / 전체 공간';
  } else if (key === 'network' && counter(metric.interfaceCount) && counter(metric.ipv4Count) && counter(metric.ipv6Count) && Array.isArray(metric.interfaces)) {
    text = '인터페이스 ' + metric.interfaceCount + '개 · IPv4 ' + metric.ipv4Count + '개 · IPv6 ' + metric.ipv6Count + '개';
    note = metric.interfaces.length ? metric.interfaces.map(item => {
      const lines = item.name + ': ' + item.addresses.map(address => address.family + ' ' + address.address
        + (address.cidr ? ' (' + address.cidr + ')' : address.netmask ? ' (마스크 ' + address.netmask + ')' : '')).join(', ');
      return lines;
    }).join('\n') : '표시할 비내부 네트워크 주소가 없습니다.';
  } else if (key === 'firewall' && Array.isArray(metric.profiles) && metric.profiles.length === 3
    && ['Domain', 'Private', 'Public'].every(name => metric.profiles.some(p => p.name === name && typeof p.enabled === 'boolean'))) {
    text = metric.profiles.map(p => p.name + ' ' + (p.enabled ? '켜짐' : '꺼짐')).join(' · ');
    note = 'Windows 방화벽 설정 읽기 전용 조회입니다. 이 앱은 설정을 변경하지 않습니다.';
  } else if (key === 'events' && metric.logs && typeof metric.logs === 'object') {
    const describeLog = name => {
      const log = metric.logs[name];
      if (log?.state !== 'ok') return name + ': 확인 불가 (' + reasonText(log?.reason) + ')';
      return name + ': 경고 ' + log.warningCount + '건 · 오류 ' + log.errorCount + '건'
        + (log.truncated ? ' · 최근 ' + log.sampleLimit.toLocaleString('ko-KR') + '건 표본(일부 집계)' : '');
    };
    const systemLog = metric.logs.System, appLog = metric.logs.Application;
    text = describeLog('System') + '\n' + describeLog('Application');
    const since = metric.since || systemLog?.since || appLog?.since;
    const until = metric.until || systemLog?.until || appLog?.until;
    note = '조회 범위: ' + dateText(since) + ' ~ ' + dateText(until)
      + '\n경고·오류 건수는 침해 또는 공격 탐지 결과가 아닙니다. 보안 판정이 아닙니다.';
    if (metric.state === 'unavailable') state = 'unavailable';
  }
  if (!text) return {text: '확인 불가', note: '응답의 값이나 단위를 확인할 수 없습니다. 정상으로 판단하지 마세요.', state: 'unavailable', measuredAt: metric?.measuredAt};
  if (metric.measuredAt) note += '\n조회 시각: ' + dateText(metric.measuredAt);
  return {text, note, state, measuredAt: metric.measuredAt};
}

export function formatMetricDelta(current, previous, unit, digits = 1) {
  if (previous === undefined || previous === null) return '직전 측정 없음';
  if (!number(current)) return '비교 불가 · 현재 측정값 확인 불가';
  if (!number(previous)) return '비교 불가 · 이전 측정값 확인 불가';
  const delta = current - previous;
  return '직전 대비 ' + (delta >= 0 ? '+' : '') + delta.toFixed(digits) + ' ' + unit;
}

export function mountPcStatus(host, {fetchImpl = globalThis.fetch?.bind(globalThis), intervalMs = 10000, timeoutMs = 10000, onMeasurement = () => {}} = {}) {
  const doc = host.ownerDocument, win = doc.defaultView;
  const reportMeasurement = value => { try { onMeasurement(value); } catch { /* Dashboard display must not interrupt the PC status view. */ } };
  const make = (tag, text, cls) => {const node = doc.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node;};
  const heading = make('h2', '내 PC 상태');
  const intro = make('p', '이 앱을 실행한 PC의 값을 읽습니다. 제공된 조회 기능이며 학생 구현 성취와 구분합니다. 이 결과는 AI나 외부 서버로 자동 전송하지 않습니다.', 'muted');
  const refresh = make('button', '내 PC 확인', 'btn'); refresh.type = 'button';
  const label = make('label', '', 'pc-auto'); const auto = doc.createElement('input'); auto.type = 'checkbox';
  label.append(auto, doc.createTextNode(' 10초마다 확인 (앱 탭이 보이는 동안)'));
  const status = make('p', '아직 조회하지 않았습니다.', 'muted'); status.setAttribute('role', 'status');
  const grid = make('div', '', 'pc-metrics');
  const rows = new Map();
  for (const [key, title] of Object.entries({cpu: 'CPU', memory: '메모리', disk: '디스크', network: '네트워크', firewall: 'Windows 방화벽', events: 'Windows 기록'})) {
    const article = make('article', '', 'pc-metric'), value = make('p', '아직 조회하지 않음', 'pc-value'), note = make('p', '', 'muted');
    article.append(make('h3', title), value, note); grid.append(article); rows.set(key, {article, value, note});
  }
  host.replaceChildren(heading, intro, refresh, label, status, grid);
  let disposed = false, controller = null, generation = 0, timer = null;
  function stopTimer() {if (timer !== null) win.clearTimeout(timer); timer = null;}
  function next() {stopTimer(); if (!disposed && auto.checked && !doc.hidden) timer = win.setTimeout(() => {void read();}, Math.max(10000, intervalMs));}
  function unavailable() {
    for (const row of rows.values()) {row.article.dataset.state = 'unavailable'; row.value.textContent = '이번 조회 확인 불가'; row.note.textContent = '이전 값을 현재 상태로 표시하지 않습니다.';}
    reportMeasurement({status: 'unavailable'});
  }
  async function read() {
    if (disposed || doc.hidden) return;
    stopTimer(); controller?.abort(); const own = ++generation, abort = new AbortController(); controller = abort;
    refresh.disabled = true; status.textContent = '이 PC에서 읽는 중…';
    let timedOut = false;
    const deadline = win.setTimeout(() => {timedOut = true; abort.abort();}, timeoutMs);
    try {
      const stopped = new Promise((_, reject) => abort.signal.addEventListener('abort', () => reject(Error('cancelled')), {once: true}));
      const result = await Promise.race([Promise.resolve().then(async () => {
        const response = await fetchImpl('/api/pc/status', {cache: 'no-store', signal: abort.signal});
        if (!response.ok) throw Error('failed'); return response.json();
      }), stopped]);
      if (disposed || own !== generation) return;
      const data = result?.ok === true ? result.data : null;
      const measured = typeof data?.measuredAt === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(data.measuredAt) ? Date.parse(data.measuredAt) : NaN;
      if (data?.schema !== 'aleph.on.pc-status.v1' || data.source !== 'local-pc' || !Number.isFinite(measured) || Math.abs(Date.now() - measured) > 60000) throw Error('stale');
      for (const [key, row] of rows) {
        const info = pcMetricText(key, data.metrics?.[key]);
        row.article.dataset.state = info.state; row.value.textContent = info.text; row.note.textContent = info.note;
      }
      const cpu = data.metrics?.cpu, memory = data.metrics?.memory, disk = data.metrics?.disk;
      const cpuInfo = pcMetricText('cpu', cpu), memoryInfo = pcMetricText('memory', memory), diskInfo = pcMetricText('disk', disk);
      reportMeasurement({
        status: 'ok', measuredAt: new Date(measured).toISOString(),
        cpuPercent: cpuInfo.state === 'measured' ? cpu.usagePercent : null,
        memoryUsedBytes: memoryInfo.state === 'measured' ? memory.usedBytes : null,
        memoryTotalBytes: memoryInfo.state === 'measured' ? memory.totalBytes : null,
        diskFreeBytes: diskInfo.state === 'measured' ? disk.freeBytes : null,
        diskTotalBytes: diskInfo.state === 'measured' ? disk.totalBytes : null,
      });
      status.textContent = `이 PC 마지막 실측 · ${new Date(measured).toLocaleString('ko-KR')} · 보안 서버 연결 상태와 별도`;
    } catch {
      if (disposed || own !== generation) return;
      unavailable(); status.textContent = timedOut ? REASONS.timeout : '이번 상태를 확인하지 못했습니다. 앱이 실행 중인지 확인하고 다시 조회하세요.';
    } finally {
      win.clearTimeout(deadline);
      if (!disposed && own === generation) {controller = null; refresh.disabled = false; next();}
    }
  }
  const visibility = () => {
    if (doc.hidden) {stopTimer(); generation++; controller?.abort(); controller = null; refresh.disabled = false; unavailable(); status.textContent = '화면을 보지 않는 동안 자동 확인을 멈췄습니다.';}
    else if (auto.checked) void read();
  };
  refresh.addEventListener('click', read);
  const onAuto = () => {if (auto.checked) void read(); else stopTimer();}; auto.addEventListener('change', onAuto);
  doc.addEventListener('visibilitychange', visibility);
  const dispose = () => {if (disposed) return; disposed = true; generation++; stopTimer(); controller?.abort(); refresh.removeEventListener('click', read); auto.removeEventListener('change', onAuto); doc.removeEventListener('visibilitychange', visibility); win.removeEventListener('pagehide', dispose);};
  win.addEventListener('pagehide', dispose, {once: true});
  return {read, dispose};
}


const SECURITY_DASHBOARD_SVG_NS = 'http://www.w3.org/2000/svg';
const securityDashboardNumber = value => typeof value === 'number' && Number.isFinite(value);
const securityDashboardTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

export function mountSecurityDashboard(host) {
  const doc = host.ownerDocument;
  const make = (tag, text = '', className = '') => {
    const node = doc.createElement(tag);
    if (text !== '') node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const svg = (tag, attrs = {}) => {
    const node = doc.createElementNS(SECURITY_DASHBOARD_SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  };
  const bytes = value => (value / 1024 ** 3).toFixed(1) + ' GiB';
  const time = value => securityDashboardTime(value) ? new Date(value).toLocaleString('ko-KR') : '시각 확인 불가';

  const root = make('div', '', 'dashboard');
  const heading = make('div', '', 'dashboard-header');
  heading.append(make('h2', '통합 보안 관제'));
  heading.append(make('p', '실제 PC 실측값과 보안 기록의 출처를 구분해 표시합니다.', 'muted'));
  const cards = make('div', '', 'dashboard-kpis');
  const createCard = title => {
    const box = make('article', '', 'dashboard-kpi');
    const value = make('p', '측정 전', 'dashboard-kpi-value');
    const note = make('p', '실제 PC 측정 전', 'dashboard-kpi-note');
    box.append(make('h3', title), value, note);
    cards.append(box);
    return {box, value, note};
  };
  const cpu = createCard('CPU 사용률');
  const memory = createCard('메모리 사용');
  const disk = createCard('디스크 여유');
  const sdp = createCard('SDP 연결');

  const lower = make('div', '', 'dashboard-bottom');
  const trend = make('section', '', 'dashboard-panel');
  trend.append(make('h2', 'PC 자원 사용 추이'));
  trend.append(make('p', '성공한 실제 PC 측정값만 그래프에 반영합니다.', 'dashboard-panel-note'));
  const legend = make('div', '', 'dashboard-legend');
  for (const [key, label] of [['cpu', 'CPU'], ['memory', '메모리'], ['disk', '디스크 사용률']]) {
    const item = make('span', '', 'dashboard-legend-item');
    item.append(make('span', '', 'dashboard-legend-dot dashboard-legend-' + key));
    item.append(doc.createTextNode(label));
    legend.append(item);
  }
  const chart = svg('svg', {viewBox: '0 0 600 210', role: 'img', 'aria-label': 'CPU, 메모리, 디스크 사용률의 실제 측정 추이'});
  const chartStatus = make('p', '아직 측정값이 없습니다. 아래의 「내 PC 확인」을 눌러 첫 측정을 진행하세요.', 'dashboard-chart-status');
  trend.append(legend, chart, chartStatus);

  const records = make('section', '', 'dashboard-panel');
  records.append(make('h2', '최근 보안 기록'));
  const source = make('p', '원천 연결 확인 중', 'dashboard-panel-note');
  const list = make('ul', '', 'dashboard-events');
  records.append(source, list);
  lower.append(trend, records);
  root.append(heading, cards, lower);
  host.replaceChildren(root);

  let mode = 'unknown';
  let events = {status: 'loading'};
  let sdpConnection = {status: 'checking'};
  let pc = {status: 'idle'};
  const history = [];
  const maxPoints = 24;

  function renderCards() {
    const measured = pc.status === 'ok';
    const stamp = measured ? '실제 PC 실측 · ' + time(pc.measuredAt)
      : pc.status === 'unavailable' ? '이번 조회 확인 불가' : '실제 PC 측정 전';

    if (measured && securityDashboardNumber(pc.cpu) && pc.cpu >= 0 && pc.cpu <= 100) {
      cpu.box.dataset.state = 'measured'; cpu.value.textContent = pc.cpu.toFixed(1) + '%'; cpu.note.textContent = stamp + ' · ' + (pc.delta?.cpu || '직전 측정 없음');
    } else {
      cpu.box.dataset.state = 'unavailable';
      cpu.value.textContent = measured || pc.status === 'unavailable' ? '확인 불가' : '측정 전';
      cpu.note.textContent = measured ? '이번 측정에서 CPU 값을 확인하지 못했습니다.' : stamp;
    }

    const memoryOk = measured && securityDashboardNumber(pc.memoryUsed) && securityDashboardNumber(pc.memoryTotal)
      && pc.memoryTotal > 0 && pc.memoryUsed >= 0 && pc.memoryUsed <= pc.memoryTotal;
    if (memoryOk) {
      memory.box.dataset.state = 'measured';
      memory.value.textContent = bytes(pc.memoryUsed) + ' / ' + bytes(pc.memoryTotal);
      memory.note.textContent = (pc.memoryUsed / pc.memoryTotal * 100).toFixed(1) + '% 사용 · ' + stamp + ' · ' + (pc.delta?.memory || '직전 측정 없음');
    } else {
      memory.box.dataset.state = 'unavailable';
      memory.value.textContent = measured || pc.status === 'unavailable' ? '확인 불가' : '측정 전';
      memory.note.textContent = measured ? '이번 측정에서 메모리 값을 확인하지 못했습니다.' : stamp;
    }

    const diskOk = measured && securityDashboardNumber(pc.diskFree) && securityDashboardNumber(pc.diskTotal)
      && pc.diskTotal > 0 && pc.diskFree >= 0 && pc.diskFree <= pc.diskTotal;
    if (diskOk) {
      disk.box.dataset.state = 'measured';
      disk.value.textContent = bytes(pc.diskFree) + ' 여유';
      disk.note.textContent = ((pc.diskTotal - pc.diskFree) / pc.diskTotal * 100).toFixed(1) + '% 사용 · ' + stamp + ' · ' + (pc.delta?.disk || '직전 측정 없음');
    } else {
      disk.box.dataset.state = 'unavailable';
      disk.value.textContent = measured || pc.status === 'unavailable' ? '확인 불가' : '측정 전';
      disk.note.textContent = measured ? '이번 측정에서 디스크 값을 확인하지 못했습니다.' : stamp;
    }

    const labels = {
      connected: ['연결됨', 'connected', '실제 SDP 응답 확인'],
      demo: ['SDP 미연결', 'demo', '예제 데이터 모드 · 실제 SDP 응답 없음'],
      disconnected: ['SDP 미연결', 'disconnected', '실제 SDP 서버 응답 없음'],
      unknown: ['확인 불가', 'unknown', sdpConnection.reason || 'SDP 응답을 검증하지 못했습니다.'],
      checking: ['확인 중', 'unknown', '실제 SDP 응답을 기다리는 중']
    };
    const current = labels[sdpConnection.status] || labels.unknown;
    sdp.box.dataset.state = current[1];
    sdp.value.textContent = current[0];
    sdp.note.textContent = current[2] + (sdpConnection.checkedAt ? ' · 확인 시각 ' + time(sdpConnection.checkedAt) : '');
  }

  function renderChart() {
    chart.replaceChildren();
    const left = 42, right = 586, top = 14, bottom = 170;
    for (const tick of [0, 25, 50, 75, 100]) {
      const y = bottom - tick / 100 * (bottom - top);
      chart.append(svg('line', {x1: left, y1: y, x2: right, y2: y, class: 'dashboard-chart-grid'}));
      const label = svg('text', {x: 5, y: y + 4, class: 'dashboard-chart-axis'});
      label.textContent = tick + '%';
      chart.append(label);
    }
    const series = [
      ['cpu', 'dashboard-series-cpu'],
      ['memory', 'dashboard-series-memory'],
      ['disk', 'dashboard-series-disk']
    ];
    for (const [key, className] of series) {
      let segment = [];
      const flush = () => {
        if (!segment.length) return;
        const path = segment.map((point, index) =>
          (index === 0 ? 'M ' : 'L ') + point.x.toFixed(1) + ' ' + point.y.toFixed(1)
        ).join(' ');
        chart.append(svg('path', {d: path, class: 'dashboard-series ' + className}));
        segment = [];
      };
      history.forEach((sample, index) => {
        const value = sample[key];
        if (!securityDashboardNumber(value) || value < 0 || value > 100) { flush(); return; }
        const x = history.length === 1 ? (left + right) / 2 : left + index / (history.length - 1) * (right - left);
        const y = bottom - value / 100 * (bottom - top);
        segment.push({x, y});
        chart.append(svg('circle', {cx: x, cy: y, r: 3.2, class: 'dashboard-dot-' + key}));
      });
      flush();
    }
    if (history.length) {
      const first = svg('text', {x: left, y: 202, class: 'dashboard-chart-axis'});
      first.textContent = new Date(history[0].at).toLocaleTimeString('ko-KR', {hour: '2-digit', minute: '2-digit'});
      chart.append(first);
      if (history.length > 1) {
        const last = svg('text', {x: right, y: 202, 'text-anchor': 'end', class: 'dashboard-chart-axis'});
        last.textContent = new Date(history[history.length - 1].at).toLocaleTimeString('ko-KR', {hour: '2-digit', minute: '2-digit'});
        chart.append(last);
      }
    }
    chartStatus.textContent = history.length
      ? '실제 측정 ' + history.length + '회 · 최근 ' + time(history[history.length - 1].at) + ' · 새로고침 전까지 임시 유지'
      : '아직 측정값이 없습니다. 「내 PC 확인」으로 실제 측정을 시작하세요.';
  }

  function renderRecords() {
    list.replaceChildren();
    source.textContent = sdpConnection.status === 'demo' ? '예제 사건 · 실제 SDP/XDR 기록이 아닙니다.'
      : sdpConnection.status === 'connected' ? '실제 SDP 응답 확인 · 연결 원천의 본인 범위 기록'
      : sdpConnection.status === 'disconnected' ? 'SDP 미연결 · 실제 보안 서버 기록을 조회하지 않았습니다.'
      : 'SDP 연결 확인 불가 · 실제 보안 기록 여부를 판단할 수 없습니다.';

    if (sdpConnection.status !== 'connected' && sdpConnection.status !== 'demo') {
      list.append(make('li', sdpConnection.status === 'disconnected'
        ? 'SDP 미연결 상태입니다. PC 상태 조회 성공과 SDP 연결은 서로 별개입니다.'
        : 'SDP 연결 응답을 확인하지 못했습니다. 실제 기록이 없거나 안전하다는 뜻이 아닙니다.', 'dashboard-empty'));
      return;
    }
    if (events.status === 'loading') {
      list.append(make('li', '보안 기록을 불러오는 중입니다.', 'dashboard-empty'));
      return;
    }
    if (events.status !== 'ok' || !Array.isArray(events.data)) {
      list.append(make('li', '보안 기록을 확인하지 못했습니다. 기록이 없거나 안전하다는 뜻이 아닙니다.', 'dashboard-empty'));
      return;
    }
    const rows = events.data.slice()
      .filter(row => row && typeof row.id === 'string' && securityDashboardTime(row.at) && typeof row.summary === 'string')
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5);
    if (!rows.length) {
      list.append(make('li', sdpConnection.status === 'demo' ? '표시할 예시 사건이 없습니다.' : '원천에서 반환한 보안 기록이 없습니다.', 'dashboard-empty'));
      return;
    }
    for (const row of rows) {
      const item = make('li', '', 'dashboard-event');
      const kind = row.kind === 'xdr' ? 'XDR 사건' : row.kind === 'access' ? '접속 기록' : '기록';
      item.append(make('span', kind, 'dashboard-event-kind'));
      item.append(make('time', time(row.at), 'dashboard-event-time'));
      item.append(make('p', row.summary.length > 180 ? row.summary.slice(0, 177) + '…' : row.summary, 'dashboard-event-summary'));
      list.append(item);
    }
  }
  const render = () => { renderCards(); renderChart(); renderRecords(); };
  return {
    update({mode: nextMode = 'unknown', events: nextEvents = {status: 'loading'}, sdpConnection: nextSdpConnection = {status: 'checking'}} = {}) {
      mode = ['connected', 'demo', 'disconnected', 'unknown'].includes(nextMode) ? nextMode : 'unknown';
      events = nextEvents && typeof nextEvents === 'object' ? nextEvents : {status: 'error'};
      const allowedSdpStates = ['connected', 'disconnected', 'demo', 'unknown', 'checking'];
      sdpConnection = nextSdpConnection && allowedSdpStates.includes(nextSdpConnection.status)
        ? nextSdpConnection : {status: 'unknown', reason: 'SDP 연결 응답을 확인할 수 없습니다.'};
      render();
    },
    setPcMeasurement(result) {
      if (!result || result.status !== 'ok' || !securityDashboardTime(result.measuredAt)) {
        pc = {status: 'unavailable'};
        render();
        return;
      }
      const cpuValue = securityDashboardNumber(result.cpuPercent) && result.cpuPercent >= 0 && result.cpuPercent <= 100 ? result.cpuPercent : null;
      const memoryOk = securityDashboardNumber(result.memoryUsedBytes) && securityDashboardNumber(result.memoryTotalBytes)
        && result.memoryTotalBytes > 0 && result.memoryUsedBytes >= 0 && result.memoryUsedBytes <= result.memoryTotalBytes;
      const diskOk = securityDashboardNumber(result.diskFreeBytes) && securityDashboardNumber(result.diskTotalBytes)
        && result.diskTotalBytes > 0 && result.diskFreeBytes >= 0 && result.diskFreeBytes <= result.diskTotalBytes;
      const memoryUsedGiB = memoryOk ? result.memoryUsedBytes / 1024 ** 3 : null;
      const diskFreeGiB = diskOk ? result.diskFreeBytes / 1024 ** 3 : null;
      const previous = history.length ? history[history.length - 1] : null;
      const memoryPercent = memoryOk ? result.memoryUsedBytes / result.memoryTotalBytes * 100 : null;
      const diskPercent = diskOk ? (result.diskTotalBytes - result.diskFreeBytes) / result.diskTotalBytes * 100 : null;
      pc = {
        status: 'ok', measuredAt: result.measuredAt, cpu: cpuValue,
        memoryUsed: memoryOk ? result.memoryUsedBytes : null, memoryTotal: memoryOk ? result.memoryTotalBytes : null,
        diskFree: diskOk ? result.diskFreeBytes : null, diskTotal: diskOk ? result.diskTotalBytes : null,
        delta: {
          cpu: formatMetricDelta(cpuValue, previous?.cpu, '%p'),
          memory: formatMetricDelta(memoryUsedGiB, previous?.memoryUsedGiB, 'GiB'),
          disk: formatMetricDelta(diskFreeGiB, previous?.diskFreeGiB, 'GiB')
        }
      };
      const sample = {at: pc.measuredAt, cpu: pc.cpu, memory: memoryPercent, disk: diskPercent,
        memoryUsedGiB, diskFreeGiB};
      if ([sample.cpu, sample.memory, sample.disk].some(securityDashboardNumber)) {
        history.push(sample);
        if (history.length > maxPoints) history.shift();
      }
      render();
    }
  };
}

