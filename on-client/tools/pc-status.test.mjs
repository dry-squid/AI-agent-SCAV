import test from 'node:test';
import assert from 'node:assert/strict';
import {cpuUsage, createPcStatusReader, normalizeWindowsStatus, PC_STATUS_WINDOWS_READ_COMMAND} from '../src/pc-status.mjs';
import {formatMetricDelta, pcMetricText} from '../public/pc-status-view.mjs';

const stamp = '2026-12-31T12:00:00.000Z';
const profiles = [
  {name: 'Domain', enabled: true},
  {name: 'Private', enabled: true},
  {name: 'Public', enabled: false}
];
const eventLog = (warningCount, errorCount) => ({
  state: 'ok', warningCount, errorCount, truncated: false, sampleLimit: 5000,
  since: '2026-12-30T12:00:00.000Z', until: stamp
});

test('CPU usage is calculated from two actual samples', () => {
  const before = [{times: {user: 10, nice: 0, sys: 5, idle: 80, irq: 0}}];
  const after = [{times: {user: 20, nice: 0, sys: 10, idle: 85, irq: 0}}];
  assert.deepEqual(cpuUsage(before, after), {state: 'ok', usagePercent: 75});
});

test('invalid CPU sample is not represented as a normal value', () => {
  assert.equal(cpuUsage([], []).state, 'unavailable');
});

test('System and Application event counts are normalized separately', () => {
  const normalized = normalizeWindowsStatus({
    firewall: {state: 'ok', profiles},
    events: {state: 'ok', logs: {System: eventLog(3, 2), Application: eventLog(1, 4)},
      since: '2026-12-30T12:00:00.000Z', until: stamp}
  });
  assert.equal(normalized.events.state, 'ok');
  assert.equal(normalized.events.logs.System.warningCount, 3);
  assert.equal(normalized.events.logs.Application.errorCount, 4);
  assert.equal(normalized.firewall.profiles[2].enabled, false);
});

test('one unreadable Windows log remains unavailable while the other result is preserved', () => {
  const normalized = normalizeWindowsStatus({
    firewall: {state: 'unavailable', reason: 'permission_denied'},
    events: {state: 'partial', logs: {System: eventLog(2, 1), Application: {state: 'unavailable', reason: 'permission_denied'}},
      since: '2026-12-30T12:00:00.000Z', until: stamp}
  });
  assert.equal(normalized.firewall.reason, 'permission_denied');
  assert.equal(normalized.events.state, 'partial');
  assert.equal(normalized.events.logs.System.warningCount, 2);
  assert.equal(normalized.events.logs.Application.reason, 'permission_denied');
});

test('event display explicitly says counts are not intrusion or attack detection', () => {
  const info = pcMetricText('events', {
    state: 'ok', measuredAt: stamp, since: '2026-12-30T12:00:00.000Z', until: stamp,
    logs: {System: eventLog(3, 1), Application: eventLog(2, 0)}
  });
  assert.match(info.text, /System: 경고 3건/);
  assert.match(info.text, /Application: 경고 2건/);
  assert.match(info.note, /침해 또는 공격 탐지 결과가 아닙니다/);
  assert.match(info.note, /조회 시각/);
});

test('network view includes local interface and address details without exposing MAC addresses', () => {
  const info = pcMetricText('network', {
    state: 'ok', measuredAt: stamp, interfaceCount: 1, ipv4Count: 1, ipv6Count: 1,
    interfaces: [{name: 'Ethernet', addresses: [
      {family: 'IPv4', address: '192.0.2.10', netmask: '255.255.255.0', cidr: '192.0.2.10/24'},
      {family: 'IPv6', address: '2001:db8::10', netmask: 'ffff:ffff:ffff:ffff::', cidr: '2001:db8::10/64'}
    ]}]
  });
  assert.match(info.text, /IPv4 1개 · IPv6 1개/);
  assert.match(info.note, /Ethernet/);
  assert.match(info.note, /192.0.2.10\/24/);
});

test('metric failures are shown as unavailable with a reason', () => {
  const info = pcMetricText('firewall', {state: 'unavailable', reason: 'permission_denied', measuredAt: stamp});
  assert.equal(info.text, '확인 불가');
  assert.match(info.note, /관리자 권한으로 재실행하지 않았습니다/);
});

test('memory and disk units use GiB and comparison uses signed changes', () => {
  const memory = pcMetricText('memory', {state: 'ok', usedBytes: 2 * 1024 ** 3, totalBytes: 8 * 1024 ** 3, measuredAt: stamp});
  const disk = pcMetricText('disk', {state: 'ok', freeBytes: 20 * 1024 ** 3, totalBytes: 100 * 1024 ** 3, measuredAt: stamp});
  assert.match(memory.text, /GiB/);
  assert.match(disk.text, /GiB/);
  assert.equal(formatMetricDelta(63, 58, '%p'), '직전 대비 +5.0 %p');
  assert.equal(formatMetricDelta(20, 22, 'GiB'), '직전 대비 -2.0 GiB');
  assert.equal(formatMetricDelta(10, null, 'GiB'), '비교 불가 · 이전 측정값 확인 불가');
});

test('PC reader timestamps each metric and preserves actual local network data', async () => {
  let cpuCall = 0;
  const fakeSystem = {
    cpus: () => {cpuCall++; return [{times: {user: cpuCall * 10, nice: 0, sys: cpuCall * 5, idle: cpuCall * 80, irq: 0}}];},
    totalmem: () => 8 * 1024 ** 3,
    freemem: () => 2 * 1024 ** 3,
    networkInterfaces: () => ({Ethernet: [{address: '192.0.2.15', netmask: '255.255.255.0', cidr: '192.0.2.15/24', family: 'IPv4', internal: false, mac: '00:00:00:00:00:00'}]})
  };
  const fakeDisk = async () => ({blocks: 100, bsize: 1024 ** 3, bavail: 40});
  const fakeRun = async (_exe, args) => {
    assert.ok(args.includes('-Command'));
    return {stdout: JSON.stringify({
      firewall: {state: 'ok', profiles},
      events: {state: 'ok', logs: {System: eventLog(4, 2), Application: eventLog(1, 3)},
        since: '2026-12-30T12:00:00.000Z', until: stamp}
    })};
  };
  const read = createPcStatusReader({system: fakeSystem, disk: fakeDisk, run: fakeRun, platform: 'win32',
    clock: () => new Date(stamp), pause: async () => {}});
  const data = await read({directory: 'C:/app'});
  assert.equal(data.source, 'local-pc');
  assert.equal(data.metrics.network.interfaceCount, 1);
  assert.equal(data.metrics.network.interfaces[0].addresses[0].address, '192.0.2.15');
  assert.equal(data.metrics.firewall.measuredAt, stamp);
  assert.equal(data.metrics.events.logs.System.warningCount, 4);
  for (const key of ['cpu', 'memory', 'disk', 'network', 'firewall', 'events']) assert.equal(data.metrics[key].measuredAt, stamp);
  assert.equal(data.metrics.events.logs.Application.measuredAt, stamp);
  assert.equal(Object.hasOwn(data.metrics.network.interfaces[0].addresses[0], 'mac'), false);
});

test('non-Windows platform reports Windows-only items as unsupported, not healthy', async () => {
  const fakeSystem = {cpus: () => [{times: {user: 1, nice: 0, sys: 1, idle: 8, irq: 0}}],
    totalmem: () => 100, freemem: () => 50, networkInterfaces: () => ({})};
  const read = createPcStatusReader({system: fakeSystem, disk: async () => ({blocks: 10, bsize: 10, bavail: 5}),
    platform: 'linux', run: async () => {throw new Error('must not run on non-Windows');},
    clock: () => new Date(stamp), pause: async () => {}});
  const data = await read();
  assert.equal(data.metrics.firewall.reason, 'unsupported');
  assert.equal(data.metrics.events.reason, 'unsupported');
});

test('Windows command contains read-only queries and no mutation or elevation commands', () => {
  assert.match(PC_STATUS_WINDOWS_READ_COMMAND, /Get-NetFirewallProfile/);
  assert.match(PC_STATUS_WINDOWS_READ_COMMAND, /Get-WinEvent/);\n  assert.match(PC_STATUS_WINDOWS_READ_COMMAND, /-MaxEvents 5001/);\n  assert.doesNotMatch(PC_STATUS_WINDOWS_READ_COMMAND, /\\$using:/);
  assert.doesNotMatch(PC_STATUS_WINDOWS_READ_COMMAND, /Set-NetFirewallProfile|New-NetFirewallRule|Set-NetFirewallRule|Remove-NetFirewallRule|Clear-EventLog|wevtutil\s+cl|Start-Process.*RunAs/i);
});
