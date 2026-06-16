import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import { validateAndReadFile } from '../services/fileValidator.js';
import { extractMeetingData } from '../services/extractor.js';
import { analyzeFlags } from '../services/flagAnalyzer.js';
import { generateDocx } from '../services/docxGenerator.js';
import { MeetingAnalysis, AnalysisResult } from '../types/index.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Store analyses in memory (in production, use a database)
const analysesStore = new Map<string, MeetingAnalysis[]>();

router.post('/analyze', upload.array('files', 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const analyses: MeetingAnalysis[] = [];
    const warnings: { filename: string; warning: string }[] = [];

    for (const file of files) {
      const validation = validateAndReadFile(file.buffer, file.originalname);

      if (!validation.valid) {
        warnings.push({ filename: file.originalname, warning: validation.error! });
        continue;
      }

      const meetingId = uuidv4();
      let analysis = extractMeetingData(validation.content!, file.originalname, meetingId);
      analysis = analyzeFlags(analysis);
      analyses.push(analysis);
    }

    const result: AnalysisResult = {
      analyses,
      generated_at: new Date().toISOString(),
    };

    // Store for later download
    if (analyses.length > 0) {
      analysesStore.set('latest', analyses);
    }

    res.json({ result, warnings });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze files' });
  }
});

router.get('/download/:meetingId', async (req, res) => {
  try {
    const { meetingId } = req.params;
    const analyses = analysesStore.get(meetingId) || analysesStore.get('latest') || [];

    if (analyses.length === 0) {
      res.status(404).json({ error: 'No analysis found' });
      return;
    }

    const docxBuffer = await generateDocx(analyses);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15);
    const filename = `meeting_analysis_${timestamp}.docx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', docxBuffer.length);
    res.send(Buffer.from(docxBuffer));
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Failed to generate document' });
  }
});

export default router;
