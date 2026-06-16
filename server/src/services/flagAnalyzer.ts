import { ActionItem, MeetingAnalysis } from '../types/index.js';

interface ConflictDetail {
  detail: string;
  items: string[];
}

function normalizeTask(text: string): string {
  // Remove common prefixes like "John to ", "Sarah to ", "Alice will ", etc.
  return text
    .replace(/^[A-Za-zก-๙]+\s+(to\s+|will\s+|shall\s+|จะ\s+|จะต้อง\s+)/i, '')
    .replace(/\s+by\s+.*$/i, '') // Remove "by ..." suffix
    .toLowerCase()
    .trim();
}

function findDateConflicts(actionItems: ActionItem[]): ConflictDetail | null {
  // Group by similar "what" (normalized - without name prefix)
  const dateMentions: Map<string, { who: string | null; when: string | null; id: string }[]> = new Map();

  for (const item of actionItems) {
    if (!item.when) continue;

    const key = normalizeTask(item.what).slice(0, 25);
    if (!dateMentions.has(key)) {
      dateMentions.set(key, []);
    }
    dateMentions.get(key)!.push({
      who: item.who,
      when: item.when,
      id: item.id,
    });
  }

  for (const [, items] of dateMentions) {
    if (items.length < 2) continue;

    // Check for different dates for same task
    const dates = items.map(i => i.when).filter(Boolean);
    const uniqueDates = [...new Set(dates)];

    if (uniqueDates.length > 1) {
      return {
        detail: `Multiple dates specified for the same task: ${uniqueDates.join(' vs ')}`,
        items: items.map(i => i.id),
      };
    }
  }

  return null;
}

function findOwnerConflicts(actionItems: ActionItem[]): ConflictDetail | null {
  // Group by similar "what" (normalized)
  const ownerMentions: Map<string, { who: string | null; when: string | null; id: string }[]> = new Map();

  for (const item of actionItems) {
    const key = normalizeTask(item.what).slice(0, 25);
    if (!ownerMentions.has(key)) {
      ownerMentions.set(key, []);
    }
    ownerMentions.get(key)!.push({
      who: item.who,
      when: item.when,
      id: item.id,
    });
  }

  for (const [, items] of ownerMentions) {
    if (items.length < 2) continue;

    // Check for different owners for same task without clear assignment
    const owners = items.map(i => i.who).filter(Boolean);
    const uniqueOwners = [...new Set(owners)];

    if (uniqueOwners.length > 1) {
      return {
        detail: `Multiple owners assigned to the same task without clear agreement: ${uniqueOwners.join(' and ')}`,
        items: items.map(i => i.id),
      };
    }
  }

  return null;
}

export function analyzeFlags(analysis: MeetingAnalysis): MeetingAnalysis {
  const conflicts: ConflictDetail[] = [];

  // Check for conflicting action items
  const dateConflict = findDateConflicts(analysis.action_items);
  if (dateConflict) {
    conflicts.push(dateConflict);
  }

  const ownerConflict = findOwnerConflicts(analysis.action_items);
  if (ownerConflict) {
    conflicts.push(ownerConflict);
  }

  // Flag unassigned action items
  const action_items = analysis.action_items.map(item => {
    if (!item.who) {
      return {
        ...item,
        flagged: true,
        flag_reason: 'No owner assigned',
      };
    }
    return item;
  });

  return {
    ...analysis,
    action_items,
    flags: {
      no_decision: analysis.decisions.length === 0,
      has_conflict: conflicts.length > 0,
      has_unassigned: action_items.some(ai => !ai.who),
    },
    conflicts,
  };
}
