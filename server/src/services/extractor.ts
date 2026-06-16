import { v4 as uuidv4 } from 'uuid';
import { ActionItem, Decision, MeetingAnalysis, TranscriptFormat } from '../types/index.js';
import { ParseResult, ParsedLine, parseTranscript } from './transcriptParser.js';

const DECISION_KEYWORDS = [
  'decided', 'agreed', 'confirmed', 'approved',
  'ตัดสินใจ', 'เห็นด้วย', 'อนุมัติ', 'approve', 'decision:',
];

const ACTION_KEYWORDS = ['action:', 'todo:', 'แอ็คชั่น:', 'task:', 'จะทำ', 'ต้องทำ'];

interface ExtractorResult {
  participants: string[];
  topics: string[];
  summaries: Record<string, string>;
  decisions: Decision[];
  action_items: ActionItem[];
}

function extractParticipants(parsed: ParseResult): string[] {
  const participants = new Set<string>();

  // From metadata
  if (parsed.metadata.participants) {
    parsed.metadata.participants.forEach((p: string) => participants.add(p));
  }

  // From lines (speakers)
  for (const line of parsed.lines) {
    if (line.speaker) {
      participants.add(line.speaker);
    }
  }

  return Array.from(participants);
}

function extractTopics(parsed: ParseResult): string[] {
  const topics = new Set<string>();

  // From AGENDA ITEM
  for (const line of parsed.lines) {
    if (line.topic) {
      topics.add(line.topic);
    }
  }

  // Auto-detect topic changes from content patterns
  let currentTopic = 'General';
  for (const line of parsed.lines) {
    if (!line.topic) {
      // Check for topic-like headers
      const topicMatch = line.text.match(/^(?:Topic|Agenda|หัวข้อ)[\s:]+(.+)/i);
      if (topicMatch) {
        currentTopic = topicMatch[1].trim();
        topics.add(currentTopic);
      }
    }
  }

  if (topics.size === 0) {
    topics.add('General');
  }

  return Array.from(topics);
}

function extractDecisions(parsed: ParseResult, topics: string[]): Decision[] {
  const decisions: Decision[] = [];
  const defaultTopic = topics[0] || 'General';

  for (const line of parsed.lines) {
    const text = line.text.toLowerCase();
    const hasDecisionKeyword = DECISION_KEYWORDS.some(kw => text.includes(kw));

    if (hasDecisionKeyword) {
      decisions.push({
        topic: line.topic || defaultTopic,
        text: line.text,
      });
    }
  }

  return decisions;
}

function extractActionItems(parsed: ParseResult, meetingId: string): ActionItem[] {
  const actionItems: ActionItem[] = [];

  for (const line of parsed.lines) {
    const text = line.text;
    const textLower = text.toLowerCase();

    // Check if this line contains an action keyword
    const hasActionKeyword = ACTION_KEYWORDS.some(kw => textLower.includes(kw));

    if (hasActionKeyword) {
      const actionItem = parseActionLine(text, meetingId);
      actionItems.push(actionItem);
    }
  }

  return actionItems;
}

function parseActionLine(text: string, meetingId: string): ActionItem {
  // Pattern: "Action: Bob to send report by Friday"
  // Pattern: "TODO: Alice will prepare proposal by June 14"
  // Pattern: "แอ็คชั่น: ทีม Dev ต้อง deploy ภายในวันศุกร์"

  let who: string | null = null;
  let what: string = text;
  let when: string | null = null;

  // First, strip action prefix if present
  const actionPrefixMatch = text.match(/^(action|todo|แอ็คชั่น|task)[:\s]+/i);
  let cleanText = actionPrefixMatch ? text.substring(actionPrefixMatch[0].length) : text;

  // Try to extract "Who" - name before "to" or after "will/shall"
  const toMatch = cleanText.match(/^([A-Za-zก-๙][A-Za-zก-๙\s]+)\s+to\s+/);
  if (toMatch) {
    who = toMatch[1].trim();
    what = cleanText.substring(toMatch[0].length);
  } else {
    const willMatch = cleanText.match(/^([A-Za-zก-๙][A-Za-zก-๙\s]+)\s+(?:will|shall|จะ|จะต้อง)\s+/i);
    if (willMatch) {
      who = willMatch[1].trim();
      what = cleanText.substring(willMatch[0].length);
    }
  }

  // Try to extract "When" - date patterns (using cleanText since it has the full date info)
  const whenPatterns: RegExp[] = [
    // Month and day: "January 15", "Jan 15" - capture both
    /\b((?:january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|october|oct|november|nov|december|dec)\s+\d{1,2})\b/i,
    // Day and month: "15 January" - capture both
    /\b(\d{1,2}\s+(?:january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|october|oct|november|nov|december|dec))\b/i,
    // Day of week: "Friday", "Monday"
    /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    // Numeric date: "15/01/2024", "15-01-2024"
    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/,
    // Thai day names
    /\b(ศุกร์|เสาร์|อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี)\b/,
    // Thai "within" pattern
    /ภายใน\s*(\S+)/,
    // Due pattern
    /due[:\s]+(\S+)/i,
    // EOD pattern
    /\beod\s+(\S+)/i,
    // Relative: "next Monday", "by Friday"
    /\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    /\bby\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  ];

  for (const pattern of whenPatterns) {
    const match = cleanText.match(pattern);
    if (match && match[1]) {
      when = match[1].trim();
      // Remove the when part from what
      const whenIndex = what.toLowerCase().indexOf(when.toLowerCase());
      if (whenIndex > 0) {
        what = what.substring(0, whenIndex).trim();
      }
      break;
    }
  }

  // Clean up what
  what = what
    .replace(/^(?:to\s+|will\s+|shall\s+)+/i, '')
    .trim();

  if (!what) {
    what = text;
  }

  return {
    id: `ai-${uuidv4().slice(0, 8)}`,
    meeting_id: meetingId,
    who,
    what,
    when,
    flagged: false,
    flag_reason: null,
  };
}

function generateSummaries(parsed: ParseResult, topics: string[]): Record<string, string> {
  const summaries: Record<string, string> = {};

  for (const topic of topics) {
    const topicLines = parsed.lines.filter((l: ParsedLine) => (l.topic || 'General') === topic);
    const text = topicLines.map((l: ParsedLine) => l.text).join(' ');

    // Generate summary (simple: first 5 sentences or 200 chars)
    const sentences = text.split(/[.!?]+/).filter((s: string) => s.trim()).slice(0, 5);
    const summary = sentences.join('. ').trim();

    summaries[topic] = summary || 'No summary available.';
  }

  return summaries;
}

export function extractMeetingData(
  content: string,
  filename: string,
  meetingId: string
): MeetingAnalysis {
  const parsed = parseTranscript(content);
  const participants = extractParticipants(parsed);
  const topics = extractTopics(parsed);
  const decisions = extractDecisions(parsed, topics);
  const action_items = extractActionItems(parsed, meetingId);
  const summaries = generateSummaries(parsed, topics);

  return {
    meeting_id: meetingId,
    filename,
    format_detected: parsed.format,
    participants,
    topics,
    summaries,
    decisions,
    action_items,
    flags: {
      no_decision: decisions.length === 0,
      has_conflict: false,
      has_unassigned: action_items.some(ai => !ai.who),
    },
    conflicts: [],
  };
}
