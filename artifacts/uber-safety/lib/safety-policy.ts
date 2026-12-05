/**
 * Conditional escalation policy (pure, testable).
 * Silence alone NEVER escalates. Automatic (preauthorized) escalation is
 * allowed only when ALL of the following hold:
 *   trip live, monitoring on, an anomaly is open, the rider has not responded,
 *   the waiting threshold has elapsed, an extra anomaly signal is present,
 *   and contact preauthorization is on with at least one recipient.
 */
export type CheckInResponse = 'none' | 'ok' | 'keep' | 'help';

export type EscalationInput = {
  tripLive: boolean;
  monitoringOn: boolean;
  anomalyOpen: boolean;
  response: CheckInResponse;
  waitedMin: number;
  thresholdMin: number;
  extraSignal: boolean;
  preauthorized: boolean;
  recipientCount: number;
  /** Number of data fields the notice would include; must be > 0. Defaults to 1 if omitted. */
  fieldCount?: number;
  alreadyEscalated: boolean;
};

export type PolicyCheck = { id: string; label: string; met: boolean; detail: string };
export type EscalationDecision = { allowed: boolean; checks: PolicyCheck[]; summary: string };

export function evaluateEscalation(i: EscalationInput): EscalationDecision {
  const responseText: Record<CheckInResponse, string> = {
    none: 'No response yet',
    ok: "You answered I'm OK",
    keep: 'You answered Keep Monitoring',
    help: 'You chose Need Help',
  };
  const checks: PolicyCheck[] = [
    { id: 'trip', label: 'Trip in progress', met: i.tripLive, detail: i.tripLive ? 'Trip is active' : 'Trip has ended' },
    { id: 'monitoring', label: 'Monitoring on', met: i.monitoringOn, detail: i.monitoringOn ? 'You allowed system monitoring' : 'You turned monitoring off' },
    { id: 'anomaly', label: 'Open anomaly', met: i.anomalyOpen, detail: i.anomalyOpen ? 'A check-in is open' : 'No open check-in' },
    { id: 'response', label: 'No response', met: i.response === 'none', detail: responseText[i.response] },
    {
      id: 'wait', label: `Waited ${i.thresholdMin} min`, met: i.waitedMin >= i.thresholdMin,
      detail: `${i.waitedMin} of ${i.thresholdMin} simulated min elapsed`,
    },
    { id: 'signal', label: 'Extra anomaly signal', met: i.extraSignal, detail: i.extraSignal ? 'A second signal was detected' : 'No second signal; silence alone is not danger' },
    {
      id: 'preauth', label: 'Contact preauthorization', met: i.preauthorized && i.recipientCount > 0 && (i.fieldCount ?? 1) > 0,
      detail: !i.preauthorized ? 'Off. Monitoring consent does not include contacting anyone' : i.recipientCount === 0 ? 'On, but no recipient chosen' : (i.fieldCount ?? 1) === 0 ? 'On, but no details chosen' : `On for ${i.recipientCount} contact${i.recipientCount > 1 ? 's' : ''}`,
    },
  ];
  const allowed = !i.alreadyEscalated && checks.every((c) => c.met);
  const firstMissing = checks.find((c) => !c.met);
  const summary = i.alreadyEscalated
    ? 'Escalation already happened for this check-in'
    : allowed
      ? 'All conditions met. A preauthorized simulated notice is allowed'
      : `Blocked: ${firstMissing?.detail ?? ''}`;
  return { allowed, checks, summary };
}
