// Pure fraud-scoring helpers. Persistent storage is provided by Firestore in server.ts.

export interface ClickLogEntry {
  id: string;
  timestamp: string;
  ip: string;
  isGoogleAd: boolean;
  gclid?: string;
  source: string;
  landingPage: string;
  userAgent: string;
  deviceType: 'mobile' | 'desktop' | 'tablet';
  sessionVisitsToday: number;
  dwellSeconds: number;
  suspiciousScore: number;
  threatReasons: string[];
  area: string;
  interacted: boolean;
}

export type NewClickLogEntry = Omit<
  ClickLogEntry,
  'id' | 'timestamp' | 'suspiciousScore' | 'threatReasons'
>;

export function createClickLogEntry(
  entry: NewClickLogEntry,
  repeatVisits: number,
  eventId?: string,
): ClickLogEntry {
  const reasons: string[] = [];
  let score = 10;

  if (entry.isGoogleAd || entry.gclid) score += 15;

  const visits = Math.max(1, Math.floor(repeatVisits));
  if (visits >= 4) {
    score += 50;
    reasons.push(`Extreme repeat ad clicks (${visits} visits in 24 hours)`);
  } else if (visits >= 2) {
    score += 25;
    reasons.push(`Repeated ad click: ${visits} visits in 24 hours from this IP`);
  }

  if (entry.dwellSeconds > 0 && entry.dwellSeconds < 2.5) {
    score += 35;
    reasons.push(`Instant bounce: Left page in ${entry.dwellSeconds.toFixed(1)}s`);
  } else if (entry.dwellSeconds >= 2.5 && entry.dwellSeconds < 5) {
    score += 15;
    reasons.push(`Very low dwell time: ${entry.dwellSeconds.toFixed(1)}s`);
  }

  const uaLower = entry.userAgent.toLowerCase();
  if (['headless', 'puppeteer', 'selenium', 'bot', 'crawl'].some((signature) => uaLower.includes(signature))) {
    score += 50;
    reasons.push('Automated crawler / bot signature in user-agent');
  }

  if (entry.interacted) {
    score = Math.max(5, score - 40);
    reasons.push('Visitor interacted with a call, WhatsApp or booking link');
  } else if (score >= 70) {
    reasons.push('No contact interaction recorded');
  }

  return {
    ...entry,
    id: eventId || `clk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    sessionVisitsToday: visits,
    suspiciousScore: Math.min(99, Math.max(5, score)),
    threatReasons: reasons,
  };
}

export function applyClickEventUpdate(
  item: ClickLogEntry,
  updates: { dwellSeconds?: number; interacted?: boolean },
): ClickLogEntry {
  const next = { ...item, threatReasons: [...item.threatReasons] };
  if (typeof updates.dwellSeconds === 'number' && updates.dwellSeconds > 0) {
    next.dwellSeconds = Math.min(86_400, updates.dwellSeconds);
    if (next.dwellSeconds < 2.5 && !next.interacted && next.isGoogleAd) {
      const alreadyScored = next.threatReasons.some((reason) => reason.includes('Instant bounce'));
      if (!alreadyScored) {
        next.threatReasons.push(`Instant bounce: Left page in ${next.dwellSeconds.toFixed(1)}s`);
        next.suspiciousScore = Math.min(99, next.suspiciousScore + 35);
      }
    }
  }
  if (updates.interacted && !next.interacted) {
    next.interacted = true;
    next.suspiciousScore = Math.max(5, next.suspiciousScore - 40);
    next.threatReasons.push('Visitor interacted with a call, WhatsApp or booking link');
  }
  return next;
}

export function summarizeClickLogs(clickLogs: ClickLogEntry[]) {
  const suspicious = clickLogs.filter((entry) => entry.suspiciousScore >= 75);
  const uniqueSuspiciousIps = Array.from(new Set(suspicious.map((entry) => entry.ip)));
  const totalAdClicks = clickLogs.filter((entry) => entry.isGoogleAd).length;

  return {
    totalLogs: clickLogs.length,
    totalAdClicks,
    suspiciousCount: suspicious.length,
    fraudRatePercent: totalAdClicks > 0 ? Math.round((suspicious.length / totalAdClicks) * 100) : 0,
    uniqueSuspiciousIps,
    recentLogs: clickLogs.slice(0, 100),
  };
}
