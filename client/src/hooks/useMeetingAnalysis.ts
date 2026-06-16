import { useState, useCallback } from 'react';
import { MeetingAnalysis, UploadResponse } from '../types';
import { analyzeFiles } from '../services/api';

interface UseMeetingAnalysisReturn {
  analyses: MeetingAnalysis[];
  warnings: { filename: string; warning: string }[];
  isLoading: boolean;
  error: string | null;
  analyze: (files: File[]) => Promise<void>;
  download: (meetingId: string) => void;
  reset: () => void;
}

export function useMeetingAnalysis(): UseMeetingAnalysisReturn {
  const [analyses, setAnalyses] = useState<MeetingAnalysis[]>([]);
  const [warnings, setWarnings] = useState<{ filename: string; warning: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = useCallback(async (files: File[]) => {
    setIsLoading(true);
    setError(null);

    try {
      const response: UploadResponse = await analyzeFiles(files);
      setAnalyses(response.result.analyses);
      setWarnings(response.warnings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const download = useCallback((meetingId: string) => {
    // Open download URL directly - browser will download the file
    window.open(`/api/download/${meetingId}`, '_blank');
  }, []);

  const reset = useCallback(() => {
    setAnalyses([]);
    setWarnings([]);
    setError(null);
  }, []);

  return { analyses, warnings, isLoading, error, analyze, download, reset };
}
