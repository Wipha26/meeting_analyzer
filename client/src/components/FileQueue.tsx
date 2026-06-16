import './FileQueue.css';

interface FileQueueProps {
  files: File[];
  onRemove: (index: number) => void;
  onClearAll: () => void;
}

export function FileQueue({ files, onRemove, onClearAll }: FileQueueProps) {
  if (files.length === 0) return null;

  return (
    <div className="file-queue">
      <div className="file-queue-header">
        <span className="file-queue-title">{files.length} file{files.length !== 1 ? 's' : ''} selected</span>
        <button className="clear-all-btn" onClick={onClearAll}>
          Clear all
        </button>
      </div>
      <ul className="file-list">
        {files.map((file, index) => (
          <li key={`${file.name}-${index}`} className="file-item">
            <span className="file-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </span>
            <span className="file-name">{file.name}</span>
            <span className="file-size">{(file.size / 1024).toFixed(0)} KB</span>
            <button
              className="remove-btn"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${file.name}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
