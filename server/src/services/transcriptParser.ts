import { TranscriptFormat } from '../types/index.js';

export interface ParsedLine {
  speaker?: string;
  text: string;
  timestamp?: string;
  topic?: string;
}

export interface ParseResult {
  format: TranscriptFormat;
  lines: ParsedLine[];
  metadata: {
    meeting_title?: string;
    date?: string;
    participants?: string[];
  };
}

// Format A: Speaker Colon Style
// Meeting: Project Kickoff
// Date: 2025-06-01
// Participants: Alice, Bob, Charlie
// Alice: Let's start with the timeline.
function parseFormatA(content: string): ParseResult {
  const lines = content.split('\n').filter(l => l.trim());
  const metadata: ParseResult['metadata'] = {};
  const parsedLines: ParsedLine[] = [];

  for (const line of lines) {
    // Check for metadata
    const meetingMatch = line.match(/^Meeting:\s*(.+)/i);
    if (meetingMatch) {
      metadata.meeting_title = meetingMatch[1].trim();
      continue;
    }

    const dateMatch = line.match(/^Date:\s*(.+)/i);
    if (dateMatch) {
      metadata.date = dateMatch[1].trim();
      continue;
    }

    const participantsMatch = line.match(/^Participants?:\s*(.+)/i);
    if (participantsMatch) {
      metadata.participants = participantsMatch[1].split(/[,;]/).map(p => p.trim()).filter(Boolean);
      continue;
    }

    // Speaker: message pattern (but exclude known action/todo keywords as speakers)
    const speakerMatch = line.match(/^([A-Za-zก-๙][A-Za-zก-๙\s]*):\s*(.+)/);
    if (speakerMatch) {
      const potentialSpeaker = speakerMatch[1].trim().toLowerCase();
      // Skip if the "speaker" is actually an action/todo keyword
      const actionKeywords = ['action', 'todo', 'แอ็คชั่น', 'task', 'จะทำ', 'ต้องทำ'];
      if (!actionKeywords.includes(potentialSpeaker)) {
        parsedLines.push({
          speaker: speakerMatch[1].trim(),
          text: speakerMatch[2].trim(),
        });
      } else {
        // This is actually an action line, not a speaker line
        parsedLines.push({ text: line.trim() });
      }
    } else if (line.trim()) {
      parsedLines.push({ text: line.trim() });
    }
  }

  return { format: 'FORMAT_A', lines: parsedLines, metadata };
}

// Format B: Timestamped Style (Teams/Zoom)
// [00:00:05] Alice Johnson: Good morning everyone.
function parseFormatB(content: string): ParseResult {
  const lines = content.split('\n').filter(l => l.trim());
  const metadata: ParseResult['metadata'] = {};
  const parsedLines: ParsedLine[] = [];

  for (const line of lines) {
    const timestampMatch = line.match(/^\[(\d{2}:\d{2}:\d{2})\]\s*([A-Za-zก-๙][A-Za-zก-๙\s]*):\s*(.+)/);
    if (timestampMatch) {
      parsedLines.push({
        timestamp: timestampMatch[1],
        speaker: timestampMatch[2].trim(),
        text: timestampMatch[3].trim(),
      });
    } else {
      parsedLines.push({ text: line.trim() });
    }
  }

  return { format: 'FORMAT_B', lines: parsedLines, metadata };
}

// Format C: Structured Agenda Style
// MEETING MINUTES
// Date: June 1, 2025
// Attendees: Alice, Bob, Charlie
// AGENDA ITEM 1: Budget Review
function parseFormatC(content: string): ParseResult {
  const lines = content.split('\n').filter(l => l.trim());
  const metadata: ParseResult['metadata'] = {};
  const parsedLines: ParsedLine[] = [];
  let currentTopic = '';

  for (const line of lines) {
    // Check for metadata
    const dateMatch = line.match(/^Date:\s*(.+)/i);
    if (dateMatch) {
      metadata.date = dateMatch[1].trim();
      continue;
    }

    const attendeesMatch = line.match(/^Attendees?:\s*(.+)/i);
    if (attendeesMatch) {
      metadata.participants = attendeesMatch[1].split(/[,;]/).map(p => p.trim()).filter(Boolean);
      continue;
    }

    // AGENDA ITEM pattern
    const agendaMatch = line.match(/^AGENDA ITEM\s*(\d+):\s*(.+)/i);
    if (agendaMatch) {
      currentTopic = agendaMatch[2].trim();
      parsedLines.push({ topic: currentTopic, text: line.trim() });
      continue;
    }

    // Discussion/Decision/Action patterns
    const discussionMatch = line.match(/^\s*-\s*Discussion:\s*(.+)/i);
    if (discussionMatch) {
      parsedLines.push({ topic: currentTopic, text: discussionMatch[1].trim() });
      continue;
    }

    const decisionMatch = line.match(/^\s*-\s*Decision:\s*(.+)/i);
    if (decisionMatch) {
      parsedLines.push({ topic: currentTopic, text: `DECISION: ${decisionMatch[1].trim()}` });
      continue;
    }

    const actionMatch = line.match(/^\s*-\s*Action:\s*(.+)/i);
    if (actionMatch) {
      parsedLines.push({ topic: currentTopic, text: `ACTION: ${actionMatch[1].trim()}` });
      continue;
    }

    if (line.trim()) {
      parsedLines.push({ topic: currentTopic, text: line.trim() });
    }
  }

  return { format: 'FORMAT_C', lines: parsedLines, metadata };
}

function parseGeneric(content: string): ParseResult {
  const lines = content.split('\n').filter(l => l.trim());
  const parsedLines: ParsedLine[] = lines.map(line => ({ text: line.trim() }));

  return { format: 'GENERIC', lines: parsedLines, metadata: {} };
}

export function detectFormat(content: string): TranscriptFormat {
  const lines = content.split('\n').filter(l => l.trim());

  // Check for Format C (AGENDA ITEM)
  if (lines.some(l => /^AGENDA ITEM\s*\d+:/i.test(l))) {
    return 'FORMAT_C';
  }

  // Check for Format B (timestamp)
  if (lines.some(l => /^\[\d{2}:\d{2}:\d{2}\]\s*/.test(l))) {
    return 'FORMAT_B';
  }

  // Check for Format A (Speaker:)
  if (lines.some(l => /^([A-Za-zก-๙][A-Za-zก-๙\s]*):\s*(.+)/.test(l))) {
    return 'FORMAT_A';
  }

  return 'GENERIC';
}

export function parseTranscript(content: string): ParseResult {
  const format = detectFormat(content);

  switch (format) {
    case 'FORMAT_A':
      return parseFormatA(content);
    case 'FORMAT_B':
      return parseFormatB(content);
    case 'FORMAT_C':
      return parseFormatC(content);
    default:
      return parseGeneric(content);
  }
}
