import { UploadResponse } from '../types';

const API_BASE = '/api';

export async function analyzeFiles(files: File[]): Promise<UploadResponse> {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to analyze files');
  }

  return response.json();
}

export async function downloadDocx(meetingId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE}/download/${meetingId}`);

  if (!response.ok) {
    throw new Error('Failed to download document');
  }

  return response.blob();
}
