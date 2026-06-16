import { MeetingAnalysis } from '../types';
import './FlagCards.css';

interface FlagCardsProps {
  analysis: MeetingAnalysis;
}

export function FlagCards({ analysis }: FlagCardsProps) {
  const { flags, conflicts } = analysis;

  if (!flags.no_decision && !flags.has_conflict && !flags.has_unassigned) {
    return null;
  }

  return (
    <div className="flag-cards">
      {flags.no_decision && (
        <div className="flag-card warning">
          <span className="flag-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </span>
          <div className="flag-content">
            <div className="flag-text">No Decision Made</div>
            <div className="flag-desc">This meeting did not produce any decisions.</div>
          </div>
        </div>
      )}

      {flags.has_conflict && conflicts.map((conflict, idx) => (
        <div key={idx} className="flag-card error">
          <span className="flag-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </span>
          <div className="flag-content">
            <div className="flag-text">Conflicting Information</div>
            <div className="flag-desc">{conflict.detail}</div>
          </div>
        </div>
      ))}

      {flags.has_unassigned && (
        <div className="flag-card warning">
          <span className="flag-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
              <line x1="12" y1="11" x2="12" y2="11"/>
            </svg>
          </span>
          <div className="flag-content">
            <div className="flag-text">Unassigned Action Items</div>
            <div className="flag-desc">Some action items do not have an owner assigned.</div>
          </div>
        </div>
      )}
    </div>
  );
}
