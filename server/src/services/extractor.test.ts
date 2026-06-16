import { extractMeetingData } from './extractor.js';
import { analyzeFlags } from './flagAnalyzer.js';

describe('UT-FLAG-001: Unassigned Action Item', () => {
  test('should flag action item without owner as no_owner', () => {
    const transcript = `Meeting: Test Meeting
Participants: Alice, Bob

Alice: Let's start with the timeline.
Bob: I think we need 3 months.
Action: Submit the report by next Monday.`;

    const analysis = extractMeetingData(transcript, 'test.txt', 'test-id-001');
    const flagged = analyzeFlags(analysis);

    const unassignedItems = flagged.action_items.filter(ai => !ai.who);
    expect(unassignedItems.length).toBeGreaterThan(0);
    expect(unassignedItems[0].flagged).toBe(true);
    expect(unassignedItems[0].flag_reason).toBe('No owner assigned');
  });
});

describe('UT-FLAG-002: No-Decision Meeting', () => {
  test('should flag meeting without decisions as no_decision', () => {
    const transcript = `Alice: We should think about the launch date.
Bob: I am not sure yet. Let's discuss more next time.`;

    const analysis = extractMeetingData(transcript, 'test.txt', 'test-id-002');
    const flagged = analyzeFlags(analysis);

    expect(flagged.decisions.length).toBe(0);
    expect(flagged.flags.no_decision).toBe(true);
  });
});

describe('UT-FLAG-003: Conflicting Action Items', () => {
  test('should detect conflicting dates for the same task', () => {
    const transcript = `John: We should go live on January 15.
Sarah: I thought we agreed on January 20 for the go-live.
Action: John to prepare deployment plan by January 15.
Action: Sarah to prepare deployment plan by January 20.`;

    const analysis = extractMeetingData(transcript, 'test.txt', 'test-id-003');
    const flagged = analyzeFlags(analysis);

    expect(flagged.flags.has_conflict).toBe(true);
    expect(flagged.conflicts.length).toBeGreaterThan(0);
  });

  test('should detect conflicting owners for the same task', () => {
    const transcript = `John: We should assign the report task.
Sarah: I agree, let me handle it.
Action: John to write the report by Friday.
Action: Sarah to write the report by Friday.`;

    const analysis = extractMeetingData(transcript, 'test.txt', 'test-id-004');
    const flagged = analyzeFlags(analysis);

    expect(flagged.flags.has_conflict).toBe(true);
  });
});
