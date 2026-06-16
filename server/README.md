# Server — Meeting Note Analyzer API

Express.js backend สำหรับวิเคราะห์ Meeting Transcript

## Setup

```bash
pnpm install
pnpm dev        # Development (tsx watch)
pnpm build      # Build for production
pnpm start      # Run production build
pnpm test       # Run unit tests
```

## API Endpoints

### POST `/api/analyze`

Upload และวิเคราะห์ Meeting Transcript files

**Request:**
- Content-Type: `multipart/form-data`
- Field: `files` (รองรับหลายไฟล์, สูงสุด 10 ไฟล์)

**Response:**
```json
{
  "result": {
    "analyses": [
      {
        "meeting_id": "uuid",
        "filename": "meeting.txt",
        "format_detected": "FORMAT_A",
        "participants": ["Alice", "Bob"],
        "topics": ["Budget", "Timeline"],
        "decisions": [{ "topic": "Budget", "text": "Approved $50,000" }],
        "action_items": [{
          "id": "ai-001",
          "who": "Bob",
          "what": "Send invoice",
          "when": "June 15",
          "flagged": false
        }],
        "flags": {
          "no_decision": false,
          "has_conflict": false,
          "has_unassigned": false
        }
      }
    ],
    "generated_at": "2025-06-15T10:00:00Z"
  },
  "warnings": [
    { "filename": "bad.txt", "warning": "Empty file" }
  ]
}
```

### GET `/api/download/:meetingId`

Download analysis เป็น DOCX file

**Response:**
- Content-Type: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- Filename: `meeting_analysis_YYYYMMDD_HHMMSS.docx`

## Supported Transcript Formats

| Format | Example |
|--------|---------|
| FORMAT_A | `Alice: Hello` (Speaker Colon) |
| FORMAT_B | `[00:00:05] Alice: Hello` (Timestamp) |
| FORMAT_C | `AGENDA ITEM 1: Budget Review` (Structured) |

## Services

| Service | Description |
|---------|-------------|
| `fileValidator` | ตรวจสอบไฟล์, encoding, ขนาด |
| `transcriptParser` | Parse 3 transcript formats |
| `extractor` | สกัด Participants, Topics, Decisions, Action Items |
| `flagAnalyzer` | วิเคราะห์ flags (no_decision, conflict, unassigned) |
| `docxGenerator` | สร้าง DOCX file |

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3003 | Server port |
