// 로컬 PC의 비식별 상태만 읽는다. 원격 호출·OS 설정 변경·권한 상승은 하지 않는다.
import os from 'node:os';
import {statfs} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';

const execute = promisify(execFile);
const diskRoot = fileURLToPath(new URL('../', import.meta.url));
const SAMPLE_LIMIT = 5000;
const VALID_REASONS = new Set(['permission_denied','unsupported','timeout','query_failed','invalid_response','invalid_sample','cancelled']);

// 고정된 읽기 전용 PowerShell 명령이다. 이벤트 본문·사용자·호스트·주소를 반환하거나 설정을 변경하지 않는다.
export const PC_STATUS_WINDOWS_READ_COMMAND = [
  "$ErrorActionPreference = 'Stop'",
  "$ProgressPreference = 'SilentlyContinue'",
  "$result = @{}",
  "function Read-FailureReason($failure) {",
  "  if ($failure.Exception -is [System.UnauthorizedAccessException] -or $failure.FullyQualifiedErrorId -match 'AccessDenied|Unauthorized' -or $failure.CategoryInfo.Category -eq 'PermissionDenied') { return 'permission_denied' }",
  "  return 'query_failed'",
  "}",
  "try {",
  "  $profiles = @(Get-NetFirewallProfile -ErrorAction Stop | ForEach-Object {",
  "    $enabled = switch ([string]$_.Enabled) { 'True' { $true }; 'False' { $false }; default { $null } }",
  "    @{ name = [string]$_.Name; enabled = $enabled }",
  "  })",
  "  $result.firewall = @{ state = 'ok'; profiles = $profiles }",
  "} catch { $result.firewall = @{ state = 'unavailable'; reason = (Read-FailureReason $_) } }",
  "$since = (Get-Date).AddHours(-24)",
  "$until = Get-Date",
  "$logs = @{}",
  "foreach ($log in @('System','Application')) {",
  "  try {",
  "    $items = @(Get-WinEvent -FilterHashtable @{ LogName = $log; StartTime = $since; EndTime = $until; Level = @(2,3) } -MaxEvents ($using:SAMPLE_LIMIT + 1) -ErrorAction Stop)",
  "  } catch {",
  "    if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') { $items = @() }",
  "    else { $logs[$log] = @{ state = 'unavailable'; reason = (Read-FailureReason $_) }; continue }",
  "  }",
  "  $truncated = $items.Count -gt 5000",
  "  $sample = @($items | Sort-Object -Property TimeCreated -Descending | Select-Object -First 5000)",
  "  $logs[$log] = @{ state = 'ok'; warningCount = @($sample | Where-Object { $_.Level -eq 3 }).Count; errorCount = @($sample | Where-Object { $_.Level -eq 2 }).Count; truncated = $truncated; sampleLimit = 5000; since = $since.ToUniversalTime().ToString('o'); until = $until.ToUniversalTime().ToString('o') }",
  "}",
  "$available = @($logs.Values | Where-Object { $_.state -eq 'ok' }).Count",
  "$eventState = if ($available -eq 2) { 'ok' } elseif ($available -eq 1) { 'partial' } else { 'unavailable' }",
  "$result.events = @{ state = $eventState; logs = $logs; since = $since.ToUniversalTime().ToString('o'); until = $until.ToUniversalTime().ToString('o') }",
  "$result | ConvertTo-Json -Depth 6 -Compress"
].join('\n');

const missing = reason => ({state: 'unavailable', reason: VALID_REASONS.has(reason) ? reason : 'query_failed'});
const finite = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const count = n => Number.isSafeInteger(n) && n >= 0;
const iso = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && /(?:Z|[+-]\\d{2}:\\d{2})$/.test(value);
const cpuTimes = cpus => {
  if (!Array.isArray(cpus) || !cpus.length) return null;
  let idle = 0, total = 0;
  for (const cpu of cpus) {
    const times = cpu?.times;
    if (!times || !['user', 'nice', 'sys', 'idle', 'irq'].every(k => finite(times[k]))) return null;
    idle += times.idle; total += times.user + times.nice + times.sys + times.idle + times.irq;
  }
  return {idle, total};
};

export function cpuUsage(before, after) {
  const a = cpuTimes(before), b = cpuTimes(after);
  if (!a || !b || b.total <= a.total || b.idle < a.idle || b.idle - a.idle > b.total - a.total) return missing('invalid_sample');
  return {state: 'ok', usagePercent: Math.round(1000 * (1 - (b.idle - a.idle) / (b.total - a.total))) / 10};
}

function normalizeLog(raw) {
  if (raw?.state === 'unavailable') return missing(raw.reason);
  if (raw?.state !== 'ok' || !count(raw.warningCount) || !count(raw.errorCount) || raw.warningCount + raw.errorCount > SAMPLE_LIMIT
    || raw.sampleLimit !== SAMPLE_LIMIT || typeof raw.truncated !== 'boolean' || !iso(raw.since) || !iso(raw.until)) return missing('invalid_response');
  return {state: 'ok', warningCount: raw.warningCount, errorCount: raw.errorCount, truncated: raw.truncated,
    sampleLimit: SAMPLE_LIMIT, since: new Date(raw.since).toISOString(), until: new Date(raw.until).toISOString()};
}

export function normalizeWindowsStatus(raw) {
  let firewall = missing('invalid_response');
  if (raw?.firewall?.state === 'unavailable') firewall = missing(raw.firewall.reason);
  const profiles = raw?.firewall?.profiles;
  if (raw?.firewall?.state === 'ok' && Array.isArray(profiles) && profiles.length === 3
    && ['Domain', 'Private', 'Public'].every(name => profiles.some(p => p?.name === name && typeof p.enabled === 'boolean'))) {
    firewall = {state: 'ok', profiles: ['Domain', 'Private', 'Public'].map(name => {
      const profile = profiles.find(value => value.name === name);
      return {name, enabled: profile.enabled};
    })};
  }
  const rawLogs = raw?.events?.logs;
  const logs = {
    System: normalizeLog(rawLogs?.System),
    Application: normalizeLog(rawLogs?.Application)
  };
  const available = Object.values(logs).filter(log => log.state === 'ok').length;
  const eventState = available === 2 ? 'ok' : available === 1 ? 'partial' : 'unavailable';
  const eventSince = iso(raw?.events?.since) ? new Date(raw.events.since).toISOString() : null;
  const eventUntil = iso(raw?.events?.until) ? new Date(raw.events.until).toISOString() : null;
  const events = eventSince && eventUntil
    ? {state: eventState, logs, since: eventSince, until: eventUntil}
    : {state: 'unavailable', reason: 'invalid_response', logs};
  return {firewall, events};
}

function networkMetric(system) {
  try {
    const raw = system.networkInterfaces();
    if (!raw || typeof raw !== 'object') return missing('invalid_response');
    const interfaces = [];
    for (const [name, rows] of Object.entries(raw)) {
      if (!Array.isArray(rows)) continue;
      const addresses = rows.filter(row => row && row.internal === false && typeof row.address === 'string'
        && (row.family === 'IPv4' || row.family === 'IPv6' || row.family === 4 || row.family === 6))
        .map(row => ({family: row.family === 4 ? 'IPv4' : row.family === 6 ? 'IPv6' : row.family,
          address: row.address, netmask: typeof row.netmask === 'string' ? row.netmask : null,
          cidr: typeof row.cidr === 'string' ? row.cidr : null}));
      if (addresses.length) interfaces.push({name, addresses});
    }
    const ipv4Count = interfaces.reduce((sum, item) => sum + item.addresses.filter(address => address.family === 'IPv4').length, 0);
    const ipv6Count = interfaces.reduce((sum, item) => sum + item.addresses.filter(address => address.family === 'IPv6').length, 0);
    return {state: 'ok', interfaceCount: interfaces.length, ipv4Count, ipv6Count, interfaces};
  } catch { return missing('query_failed'); }
}

function processFailureReason(error, signal) {
  if (signal?.aborted) return 'cancelled';
  if (error?.code === 'EACCES' || error?.code === 'EPERM' || /access is denied|permission denied|unauthorized access/i.test(String(error?.message ?? ''))) return 'permission_denied';
  if (error?.killed || error?.code === 'ETIMEDOUT') return 'timeout';
  return 'query_failed';
}

export function createPcStatusReader({system = os, disk = statfs, run = execute, platform = os.platform(), clock = () => new Date(), pause = wait} = {}) {
  return async function read({signal, directory = diskRoot} = {}) {
    signal?.throwIfAborted();
    const metrics = {};
    const cpu = (async () => {
      try {const before = system.cpus(); await pause(200, undefined, {signal}); metrics.cpu = {...cpuUsage(before, system.cpus()), sampleMs: 200};}
      catch {metrics.cpu = missing(signal?.aborted ? 'cancelled' : 'query_failed');}
    })();
    try {
      const totalBytes = system.totalmem(), freeBytes = system.freemem();
      metrics.memory = finite(totalBytes) && totalBytes > 0 && finite(freeBytes) && freeBytes <= totalBytes
        ? {state: 'ok', usedBytes: totalBytes - freeBytes, totalBytes} : missing('invalid_response');
    } catch {metrics.memory = missing('query_failed');}
    metrics.network = networkMetric(system);
    const drive = (async () => {
      try {
        const d = await disk(directory);
        const totalBytes = Number(d.blocks) * Number(d.bsize), freeBytes = Number(d.bavail) * Number(d.bsize);
        metrics.disk = finite(totalBytes) && totalBytes > 0 && finite(freeBytes) && freeBytes <= totalBytes
          ? {state: 'ok', totalBytes, freeBytes} : missing('invalid_response');
      } catch {metrics.disk = missing('query_failed');}
    })();
    const windows = (async () => {
      if (platform !== 'win32') {metrics.firewall = missing('unsupported'); metrics.events = missing('unsupported'); return;}
      try {
        const exe = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
        const {stdout} = await run(exe, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', PC_STATUS_WINDOWS_READ_COMMAND],
          {windowsHide: true, encoding: 'utf8', timeout: 8000, maxBuffer: 128 * 1024, signal});
        Object.assign(metrics, normalizeWindowsStatus(JSON.parse(stdout.trim())));
      } catch (error) {
        const reason = processFailureReason(error, signal);
        metrics.firewall = missing(reason);
        metrics.events = {state: 'unavailable', reason, logs: {System: missing(reason), Application: missing(reason)}};
      }
    })();
    await Promise.all([cpu, drive, windows]);
    signal?.throwIfAborted();
    const measuredAt = clock().toISOString();
    for (const metric of Object.values(metrics)) {
      if (!metric || typeof metric !== 'object') continue;
      metric.measuredAt = measuredAt;
      if (metric.logs && typeof metric.logs === 'object') {
        for (const log of Object.values(metric.logs)) if (log && typeof log === 'object') log.measuredAt = measuredAt;
      }
    }
    return {schema: 'aleph.on.pc-status.v1', measuredAt, source: 'local-pc', metrics};
  };
}

export const readPcStatus = createPcStatusReader();

