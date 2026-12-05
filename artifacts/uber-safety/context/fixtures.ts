import type { CheckInResponse } from '@/lib/safety-policy';

export type Person = { id: string; name: string; phone: string; relation?: string };
export type ShareField = 'eta' | 'route' | 'vehicle' | 'driver' | 'live';
export const FIELD_LABELS: Record<ShareField, { title: string; desc: string }> = {
  eta: { title: 'Arrival time', desc: 'When you arrive, no location' },
  route: { title: 'Route overview', desc: 'Pickup, destination and planned route' },
  vehicle: { title: 'Vehicle details', desc: 'Make, color and license plate' },
  driver: { title: 'Driver first name', desc: 'Name only, never a phone number' },
  live: { title: 'Live location', desc: 'Vehicle position during the trip (simulated)' },
};
export type Duration = 'trip' | '30' | '60';
export const DURATION_LABELS: Record<Duration, string> = { trip: 'Until this trip ends', '30': '30 minutes', '60': '60 minutes' };
export const PURPOSES = ['Let someone know I arrived', 'Someone keeps an eye on a late ride', 'Heading somewhere unfamiliar'];
export const RELATIONS = ['Family', 'Friend', 'Roommate', 'Coworker'];

export type ShareConfig = { recipients: string[]; fields: ShareField[]; purpose: string; duration: Duration };
export type Sharing = { active: boolean; config: ShareConfig; startedAt: number; expiresAt?: number; endedAt?: number; endReason?: string };
export type Phase = 'searching' | 'pickup' | 'onTrip' | 'completed' | 'cancelled';
export type Vehicle = { id: string; name: string; desc: string; seats: number; price: number; eta: number };
export type ChatMsg = { id: string; from: 'me' | 'driver' | 'system'; text: string; t: number };
export type TripEvent = { t: number; text: string; kind: 'trip' | 'share' | 'alert' | 'quiet' | 'escalation' };

export type SafetyPrefs = {
  monitoring: boolean;
  confirmOk: boolean;
  confirmKeep: boolean;
  contactPreauth: boolean;
  preauthRecipients: string[];
  preauthFields: ShareField[];
  waitMin: number;
};
export const DEFAULT_PREFS: SafetyPrefs = {
  monitoring: true, confirmOk: false, confirmKeep: false,
  contactPreauth: false, preauthRecipients: [], preauthFields: ['eta', 'route'], waitMin: 3,
};
export const WAIT_OPTIONS = [2, 3, 5];

export type AnomalyKind = 'route' | 'stop';
export const ANOMALY_LABELS: Record<AnomalyKind, { title: string; body: string; icon: 'git-branch' | 'pause-circle' }> = {
  route: { title: 'Your route changed', body: 'The car left the planned route. It may be avoiding traffic.', icon: 'git-branch' },
  stop: { title: 'Unexpected stop', body: 'The car has been stopped longer than usual.', icon: 'pause-circle' },
};
export type Anomaly = { id: string; kind: AnomalyKind; at: number; response: CheckInResponse; waitedMin: number; extraSignal: boolean; closed: boolean };
export type Escalation = { kind: 'auto' | 'user'; at: number; anomalyId?: string; recipients: string[] };
export type Monitor = { anomaly: Anomaly | null; escalation: Escalation | null; checkIns: number; endedAt?: number };
export type Stage = 'off' | 'monitoring' | 'alerting' | 'escalation' | 'ended';

export type Trip = {
  id: string; origin: string; destination: string; vehicle: Vehicle; rider: Person;
  driver: { name: string; rating: string; car: string; plate: string };
  phase: Phase; createdAt: number; sharing: Sharing | null; prefs: SafetyPrefs; monitor: Monitor;
  chat: ChatMsg[]; events: TripEvent[]; endedAt?: number;
};
export type Settings = { defaultFields: ShareField[]; routineNotices: boolean; askEachTrip: boolean; keepHistory: boolean; safety: SafetyPrefs };

export const VEHICLES: Vehicle[] = [
  { id: 'x', name: 'UberX', desc: 'Affordable everyday rides', seats: 4, price: 18.42, eta: 3 },
  { id: 'comfort', name: 'Comfort', desc: 'Newer cars with extra legroom', seats: 4, price: 24.87, eta: 5 },
  { id: 'xl', name: 'UberXL', desc: 'Larger cars for up to 6', seats: 6, price: 33.15, eta: 7 },
];
export const CURRENT_LOCATION = 'Current location, 1455 Market St';
export const PLACES = [
  { name: 'Ferry Building', addr: '1 Ferry Building, San Francisco' },
  { name: 'SFO Terminal 2', addr: 'San Francisco International Airport' },
  { name: 'Dolores Park', addr: '19th St and Dolores St' },
  { name: 'SF Public Library', addr: '100 Larkin St' },
  { name: 'Valencia Street', addr: 'Mission District' },
];
export const ME: Person = { id: 'me', name: 'Me', phone: 'This account' };
export const DEFAULT_RIDERS: Person[] = [
  { id: 'r1', name: 'Maya Chen', phone: '+1 415 *** 2041', relation: 'Roommate' },
  { id: 'r2', name: 'Lena Park', phone: '+1 628 *** 7730', relation: 'Family' },
];
export const DEFAULT_CONTACTS: Person[] = [
  { id: 'c1', name: 'Jordan Ellis', phone: '+1 415 *** 5182', relation: 'Friend' },
  { id: 'c2', name: 'Priya Shah', phone: '+1 510 *** 0916', relation: 'Family' },
  { id: 'c3', name: 'Sam Okafor', phone: '+1 650 *** 3307', relation: 'Coworker' },
];
export const DEFAULT_SETTINGS: Settings = { defaultFields: ['eta', 'route'], routineNotices: true, askEachTrip: true, keepHistory: true, safety: DEFAULT_PREFS };
export const DRIVER = { name: 'Marcus', rating: '4.93', car: 'Gray Toyota Camry', plate: '8KDT291' };
export const REPLIES = ['Got it, thanks.', 'Almost there, please wait by the curb.', 'Understood, following the map.', 'No problem.'];

export const fmtTime = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const fmtDate = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const riderLabel = (p: Person) => (p.id === 'me' ? 'Me' : p.name);
export const isExpired = (s: Sharing) => !!s.expiresAt && Date.now() >= s.expiresAt;
export const isLive = (t: Trip | null | undefined) => !!t && (t.phase === 'searching' || t.phase === 'pickup' || t.phase === 'onTrip');

export function stageOf(t: Trip): Stage {
  if (!isLive(t)) return 'ended';
  if (t.monitor.escalation) return 'escalation';
  if (t.monitor.anomaly && !t.monitor.anomaly.closed) return 'alerting';
  return t.prefs.monitoring ? 'monitoring' : 'off';
}
