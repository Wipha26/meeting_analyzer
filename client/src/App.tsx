import { useState, useCallback } from 'react';
import { FileUploader } from './components/FileUploader';
import { FileQueue } from './components/FileQueue';
import { MeetingResult } from './components/MeetingResult';
import { useMeetingAnalysis } from './hooks/useMeetingAnalysis';
import './App.css';

export default function App() {
  const [files, setFiles] = useState<File[]>([]);
  const { analyses, warnings, isLoading, error, analyze, download, reset } = useMeetingAnalysis();

  const handleFilesSelected = useCallback((newFiles: File[]) => {
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleClearAll = useCallback(() => {
    setFiles([]);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (files.length > 0) {
      await analyze(files);
    }
  }, [files, analyze]);

  const handleAnalyzeNew = useCallback(() => {
    setFiles([]);
    reset();
  }, [reset]);

  const handleDownload = useCallback(() => {
    download('latest');
  }, [download]);

  if (analyses.length > 0) {
    return (
      <div className="app">
        <header className="app-header">
          <div className="header-content">
            <div>
              <h1>Meeting <span>Analyzer</span></h1>
            </div>
          </div>
        </header>
        <main className="app-main">
          <MeetingResult
            analyses={analyses}
            onDownload={handleDownload}
            onAnalyzeNew={handleAnalyzeNew}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div>
            <h1>Meeting <span>Analyzer</span></h1>
            <p>Upload transcripts to extract decisions and action items</p>
          </div>
        </div>
      </header>

      <main className="app-main">
        {error && <div className="error-message">{error}</div>}

        {warnings.length > 0 && (
          <div className="warnings">
            <h4>Warnings</h4>
            <ul>
              {warnings.map((w, idx) => (
                <li key={idx}>{w.filename}: {w.warning}</li>
              ))}
            </ul>
          </div>
        )}

        <FileUploader
          onFilesSelected={handleFilesSelected}
          disabled={isLoading}
        />

        <FileQueue
          files={files}
          onRemove={handleRemoveFile}
          onClearAll={handleClearAll}
        />

        {files.length > 0 && (
          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Analyze {files.length} file{files.length !== 1 ? 's' : ''}
              </>
            )}
          </button>
        )}

        {isLoading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Processing transcripts...</p>
          </div>
        )}
      </main>
    </div>
  );
}
