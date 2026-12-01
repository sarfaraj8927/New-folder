// Severity map (Plutchik-based, exactly as in the BehaviourNet thesis).
export const SEVERITY = {
  neutral: 1,
  joy: 2,
  surprise: 3,
  sadness: 3,
  anger: 4,
  fear: 4,
  disgust: 5,
};

export const EMOTIONS = Object.keys(SEVERITY);

export function sev(e) {
  return SEVERITY[e] ?? 1;
}

// Reverse-drift ending-emotion set.
export const RD_END = new Set(['neutral', 'joy', 'surprise']);

export function isReverseDrift(e1, e2) {
  return sev(e1) - sev(e2) >= 2 && RD_END.has(e2);
}

export function deltaSev(e1, e2) {
  return Math.abs(sev(e2) - sev(e1));
}