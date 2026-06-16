export type TranscriptFormat = 'FORMAT_A' | 'FORMAT_B' | 'FORMAT_C' | 'GENERIC';

export interface ActionItem {
  id: string;
  meeting_id: string;
  who: string | null;
  what: string;
  when: string | null;
  flagged: boolean;
  flag_reason: string | null;
}

export interface Decision {
  topic: string;
  text: string;
}

export interface MeetingAnalysis {
  meeting_id: string;
  filename: string;
  format_detected: TranscriptFormat;
  participants: string[];
  topics: string[];
  summaries: Record<string, string>;
  decisions: Decision[];
  action_items: ActionItem[];
  flags: {
    no_decision: boolean;
    has_conflict: boolean;
    has_unassigned: boolean;
  };
  conflicts: { detail: string; items: string[] }[];
}

export interface AnalysisResult {
  analyses: MeetingAnalysis[];
  generated_at: string;
}

export interface UploadResponse {
  result: AnalysisResult;
  warnings: { filename: string; warning: string }[];
}
