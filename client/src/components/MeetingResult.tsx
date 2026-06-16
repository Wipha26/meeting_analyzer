import { useState } from 'react';
import { MeetingAnalysis } from '../types';
import { FlagCards } from './FlagCards';
import { ActionItemsByOwner } from './ActionItemsByOwner';
import './MeetingResult.css';

interface MeetingResultProps {
  analyses: MeetingAnalysis[];
  onDownload: () => void;
  onAnalyzeNew: () => void;
}

export function MeetingResult({ analyses, onDownload, onAnalyzeNew }: MeetingResultProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  return (
    <div className="meeting-result">
      <div className="result-header">
        <h2>Analysis Results</h2>
        <div className="result-actions">
          <button className="btn-download" onClick={onDownload}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download DOCX
          </button>
          <button className="btn-new" onClick={onAnalyzeNew}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            New Analysis
          </button>
        </div>
      </div>

      <div className="meetings-list">
        {analyses.map((analysis, index) => {
          const isExpanded = expandedIndex === index;
          return (
            <div key={analysis.meeting_id} className="meeting-card">
              <button
                className="meeting-header"
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
                aria-expanded={isExpanded}
              >
                <span className="meeting-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10 9 9 9 8 9"/>
                  </svg>
                </span>
                <span className="meeting-name">{analysis.filename}</span>
                <span className={`format-badge ${analysis.format_detected.toLowerCase()}`}>
                  {analysis.format_detected.replace('FORMAT_', '')}
                </span>
                <span className="expand-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </span>
              </button>

              {isExpanded && (
                <div className="meeting-content">
                  <section className="section">
                    <h3>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                      Participants
                    </h3>
                    <p>{analysis.participants.join(', ') || 'No participants detected'}</p>
                  </section>

                  <section className="section">
                    <h3>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="8" y1="6" x2="21" y2="6"/>
                        <line x1="8" y1="12" x2="21" y2="12"/>
                        <line x1="8" y1="18" x2="21" y2="18"/>
                        <line x1="3" y1="6" x2="3.01" y2="6"/>
                        <line x1="3" y1="12" x2="3.01" y2="12"/>
                        <line x1="3" y1="18" x2="3.01" y2="18"/>
                      </svg>
                      Topics
                    </h3>
                    <ol>
                      {analysis.topics.map((topic, idx) => (
                        <li key={idx}>{topic}</li>
                      ))}
                    </ol>
                  </section>

                  <section className="section">
                    <h3>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                      Summary
                    </h3>
                    {Object.entries(analysis.summaries).map(([topic, summary]) => (
                      <p key={topic}><strong>{topic}:</strong> {summary}</p>
                    ))}
                  </section>

                  <section className="section">
                    <h3>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 11 12 14 22 4"/>
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                      </svg>
                      Decisions
                    </h3>
                    {analysis.decisions.length > 0 ? (
                      <ul>
                        {analysis.decisions.map((d, idx) => (
                          <li key={idx}>[{d.topic}] {d.text}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No decisions made</p>
                    )}
                  </section>

                  <FlagCards analysis={analysis} />

                  <section className="section">
                    <h3>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                      Action Items
                    </h3>
                    <ActionItemsByOwner actionItems={analysis.action_items} />
                  </section>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
