// 이 PC의 조회 결과만 표시한다. SDP 연결 표시·AI 입력·원격 전송과 독립적이다.
const REASONS = {
  permission_denied: '읽기 권한이 없습니다. 관리자 권한으로 바꾸기 전에 담당자에게 확인하세요.',
  unsupported: '이 운영체제에서는 이 항목을 조회하지 않습니다.',
  timeout: '조회 시간이 초과됐습니다. 잠시 후 다시 확인하세요.',
};
const bytes = n => `${(n / 1024 ** 3).toFixed(1)} GB`;
const number = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const percent = n => number(n) && n <= 100;
const counter = n => Number.isSafeInteger(n) && n >= 0;

export function pcMetricText(key, metric) {
  if (metric?.state !== 'ok') return {text: '확인 불가', note: REASONS[metric?.reason] ?? '이번 조회에서 값을 확인하지 못했습니다. 다시 확인해 주세요.', state: 'unavailable'};
  let text, note;
  if (key === 'cpu' && percent(metric.usagePercent)) {
    text = `${metric.usagePercent.toFixed(1)}% 사용`; note = '짧은 구간의 실측값입니다. 계속 높으면 사용 중인 앱을 확인하세요.';
  } else if (key === 'memory' && number(metric.usedBytes) && number(metric.totalBytes) && metric.totalBytes > 0 && metric.usedBytes <= metric.totalBytes) {
    text = `${bytes(metric.usedBytes)} / ${bytes(metric.totalBytes)}`; note = metric.usedBytes / metric.totalBytes >= .85 ? '메모리 사용량이 높습니다. 필요한 작업을 저장하고 사용 중인 앱을 확인하세요.' : '사용 중인 메모리와 전체 메모리입니다.';
  } else if (key === 'disk' && number(metric.freeBytes) && number(metric.totalBytes) && metric.totalBytes > 0 && metric.freeBytes <= metric.totalBytes) {
    text = `${bytes(metric.freeBytes)} 여유 / ${bytes(metric.totalBytes)}`; note = metric.freeBytes / metric.totalBytes < .1 ? '남은 공간이 적습니다. 삭제하기 전에 파일을 확인하고 백업하세요.' : '현재 앱이 있는 디스크의 여유 공간입니다.';
  } else if (key === 'network' && counter(metric.interfaceCount) && counter(metric.ipv4Count)) {
    text = `네트워크 인터페이스 ${metric.interfaceCount}개 · IPv4 구성 ${metric.ipv4Count}개`; note = '로컬 구성 요약입니다. 인터넷 접속이나 ZTNA 허용을 확인한 결과는 아닙니다.';
  } else if (key === 'firewall' && Array.isArray(metric.profiles) && metric.profiles.length === 3 && ['Domain', 'Private', 'Public'].every(name => metric.profiles.some(p => p.name === name && typeof p.enabled === 'boolean'))) {
    text = metric.profiles.map(p => `${p.name} ${p.enabled ? '켜짐' : '꺼짐'}`).join(' · '); note = 'Windows 방화벽 설정을 읽었습니다. 앱이 설정을 바꾸지 않습니다. 보호 전체의 안전 판정은 아닙니다.';
  } else if (key === 'events' && counter(metric.warningCount) && counter(metric.errorCount) && metric.warningCount + metric.errorCount <= 5000 && metric.sampleLimit === 5000 && typeof metric.truncated === 'boolean') {
    text = `최근 24시간 경고 ${metric.warningCount}건 · 오류 ${metric.errorCount}건${metric.truncated ? ' (일부 집계)' : ''}`; note = 'System·Application 기록을 최대 5,000건까지 읽습니다. 오류 건수는 침해 사고 판정이 아닙니다.';
  }
  return text ? {text, note, state: 'measured'} : {text: '확인 불가', note: '응답의 값이나 단위를 확인할 수 없습니다. 정상으로 판단하지 마세요.', state: 'unavailable'};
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
  const bytes = value => (value / 1024 ** 3).toFixed(1) + ' GB';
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
  const engine = createCard('보안 엔진 연결');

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
  let pc = {status: 'idle'};
  const history = [];
  const maxPoints = 24;

  function renderCards() {
    const measured = pc.status === 'ok';
    const stamp = measured ? '실제 PC 실측 · ' + time(pc.measuredAt)
      : pc.status === 'unavailable' ? '이번 조회 확인 불가' : '실제 PC 측정 전';

    if (measured && securityDashboardNumber(pc.cpu) && pc.cpu >= 0 && pc.cpu <= 100) {
      cpu.box.dataset.state = 'measured'; cpu.value.textContent = pc.cpu.toFixed(1) + '%'; cpu.note.textContent = stamp;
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
      memory.note.textContent = (pc.memoryUsed / pc.memoryTotal * 100).toFixed(1) + '% 사용 · ' + stamp;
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
      disk.note.textContent = ((pc.diskTotal - pc.diskFree) / pc.diskTotal * 100).toFixed(1) + '% 사용 · ' + stamp;
    } else {
      disk.box.dataset.state = 'unavailable';
      disk.value.textContent = measured || pc.status === 'unavailable' ? '확인 불가' : '측정 전';
      disk.note.textContent = measured ? '이번 측정에서 디스크 값을 확인하지 못했습니다.' : stamp;
    }

    const labels = {
      connected: ['연결됨', 'connected', '연결 엔진에서 상태 확인'],
      demo: ['예제 모드', 'demo', '예시 데이터 · 실제 보안 엔진 연결 아님'],
      disconnected: ['연결 없음', 'disconnected', '실제 엔진 연결 없음'],
      unknown: ['확인 불가', 'unknown', '연결 상태 확인 불가']
    };
    const current = labels[mode] || labels.unknown;
    engine.box.dataset.state = current[1];
    engine.value.textContent = current[0];
    engine.note.textContent = current[2];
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
    source.textContent = mode === 'demo' ? '예시 사건 · 실제 XDR 기록이 아닙니다.'
      : mode === 'connected' ? '연결된 원천에서 반환한 본인 범위 기록'
      : '실제 보안 기록 원천 연결 없음';

    if (mode !== 'connected' && mode !== 'demo') {
      list.append(make('li', '실제 엔진이 연결되지 않아 원천 보안 기록을 확인하지 않았습니다.', 'dashboard-empty'));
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
      list.append(make('li', mode === 'demo' ? '표시할 예시 사건이 없습니다.' : '원천에서 반환한 보안 기록이 없습니다.', 'dashboard-empty'));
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
    update({mode: nextMode = 'unknown', events: nextEvents = {status: 'loading'}} = {}) {
      mode = ['connected', 'demo', 'disconnected', 'unknown'].includes(nextMode) ? nextMode : 'unknown';
      events = nextEvents && typeof nextEvents === 'object' ? nextEvents : {status: 'error'};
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
      pc = {
        status: 'ok', measuredAt: result.measuredAt, cpu: cpuValue,
        memoryUsed: memoryOk ? result.memoryUsedBytes : null,
        memoryTotal: memoryOk ? result.memoryTotalBytes : null,
        diskFree: diskOk ? result.diskFreeBytes : null,
        diskTotal: diskOk ? result.diskTotalBytes : null
      };
      const sample = {
        at: pc.measuredAt,
        cpu: pc.cpu,
        memory: memoryOk ? pc.memoryUsed / pc.memoryTotal * 100 : null,
        disk: diskOk ? (pc.diskTotal - pc.diskFree) / pc.diskTotal * 100 : null
      };
      if ([sample.cpu, sample.memory, sample.disk].some(securityDashboardNumber)) {
        history.push(sample);
        if (history.length > maxPoints) history.shift();
      }
      render();
    }
  };
}

