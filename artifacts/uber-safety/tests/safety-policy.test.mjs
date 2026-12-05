import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateEscalation } from '../lib/safety-policy.ts';
import { DEFAULT_PREFS, isExpired, isLive, stageOf } from '../context/fixtures.ts';

const eligible = {
  tripLive: true,
  monitoringOn: true,
  anomalyOpen: true,
  response: 'none',
  waitedMin: 3,
  thresholdMin: 3,
  extraSignal: true,
  preauthorized: true,
  recipientCount: 1,
  alreadyEscalated: false,
};

test('automatic escalation requires every independent condition', () => {
  const gates = ['tripLive', 'monitoringOn', 'anomalyOpen', 'extraSignal', 'preauthorized'];
  for (let mask = 0; mask < 2 ** gates.length; mask++) {
    const input = { ...eligible };
    gates.forEach((gate, index) => { input[gate] = Boolean(mask & (1 << index)); });
    assert.equal(evaluateEscalation(input).allowed, mask === 2 ** gates.length - 1, JSON.stringify(input));
  }
});

test('silence alone never escalates, even after a long wait', () => {
  for (const waitedMin of [0, 2, 3, 5, 100]) {
    const result = evaluateEscalation({ ...eligible, waitedMin, extraSignal: false });
    assert.equal(result.allowed, false);
    assert.equal(result.checks.find((c) => c.id === 'signal').met, false);
  }
});

test('wait threshold is respected at 2, 3 and 5 simulated minutes', () => {
  for (const thresholdMin of [2, 3, 5]) {
    assert.equal(evaluateEscalation({ ...eligible, thresholdMin, waitedMin: thresholdMin - 1 }).allowed, false);
    assert.equal(evaluateEscalation({ ...eligible, thresholdMin, waitedMin: thresholdMin }).allowed, true);
  }
});

test('each rider response prevents automatic escalation', () => {
  for (const response of ['ok', 'keep', 'help']) {
    assert.equal(evaluateEscalation({ ...eligible, response }).allowed, false);
  }
});

test('monitoring is not contact consent and no recipient blocks a notice', () => {
  assert.equal(DEFAULT_PREFS.contactPreauth, false);
  assert.equal(evaluateEscalation({ ...eligible, preauthorized: false }).allowed, false);
  assert.equal(evaluateEscalation({ ...eligible, recipientCount: 0 }).allowed, false);
  assert.equal(evaluateEscalation({ ...eligible, fieldCount: 0 }).allowed, false);
});

test('closed trips, resolved checks and duplicate escalation are blocked', () => {
  for (const overrides of [
    { tripLive: false },
    { anomalyOpen: false },
    { alreadyEscalated: true },
    { monitoringOn: false },
  ]) assert.equal(evaluateEscalation({ ...eligible, ...overrides }).allowed, false);
});

test('sharing expires at an absolute deadline, not for trip-only sharing', () => {
  assert.equal(isExpired({ expiresAt: Date.now() - 1 }), true);
  assert.equal(isExpired({ expiresAt: Date.now() + 60000 }), false);
  assert.equal(isExpired({}), false);
});

test('monitoring stages reflect trip lifecycle without reopening ended trips', () => {
  const trip = {
    phase: 'onTrip',
    prefs: { ...DEFAULT_PREFS },
    monitor: { anomaly: null, escalation: null },
  };
  assert.equal(stageOf(trip), 'monitoring');
  assert.equal(stageOf({ ...trip, prefs: { ...DEFAULT_PREFS, monitoring: false } }), 'off');
  const alerting = { ...trip, monitor: { anomaly: { closed: false }, escalation: null } };
  assert.equal(stageOf(alerting), 'alerting');
  assert.equal(stageOf({ ...alerting, monitor: { ...alerting.monitor, escalation: { kind: 'auto' } } }), 'escalation');
  for (const phase of ['completed', 'cancelled']) {
    const ended = { ...alerting, phase, monitor: { ...alerting.monitor, escalation: { kind: 'auto' } } };
    assert.equal(isLive(ended), false);
    assert.equal(stageOf(ended), 'ended');
  }
});
