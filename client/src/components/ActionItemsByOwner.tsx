import { ActionItem } from '../types';
import './ActionItemsByOwner.css';

interface ActionItemsByOwnerProps {
  actionItems: ActionItem[];
}

export function ActionItemsByOwner({ actionItems }: ActionItemsByOwnerProps) {
  const grouped = new Map<string, ActionItem[]>();

  for (const item of actionItems) {
    const owner = item.who || 'Unassigned';
    if (!grouped.has(owner)) {
      grouped.set(owner, []);
    }
    grouped.get(owner)!.push(item);
  }

  if (grouped.size === 0) {
    return <p className="no-items">No action items found.</p>;
  }

  return (
    <div className="action-items-by-owner">
      {Array.from(grouped.entries()).map(([owner, items]) => (
        <div key={owner} className="owner-group">
          <h4 className="owner-name">{owner}</h4>
          <ul className="item-list">
            {items.map(item => (
              <li key={item.id} className={`action-item ${item.flagged ? 'flagged' : ''}`}>
                <span className="checkbox">
                  {item.flagged ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <line x1="12" y1="8" x2="12" y2="12"/>
                      <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    </svg>
                  )}
                </span>
                <div className="item-content">
                  <div className="item-what">{item.what}</div>
                  <div className="item-when">
                    <strong>Due:</strong> {item.when || 'N/A'}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
