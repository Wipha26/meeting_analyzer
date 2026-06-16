# Meeting Note Analyzer

เครื่องมือวิเคราะห์ Meeting Transcript อัตโนมัติ สกัดข้อมูลสำคัญและ Export เป็น MS Word

## Quick Start

```bash
# Start both server and client
pnpm dev

# Or run separately
cd server && pnpm dev   # http://localhost:3003
cd client && pnpm dev  # http://localhost:3001
```

## Project Structure

```
chom-meeting/
├── client/          # React frontend
├── server/         # Express backend
└── simple/         # Sample transcript files
```

## Tech Stack

- **Frontend:** React 18 + Vite + TypeScript
- **Backend:** Express.js + TypeScript
- **Document:** docx npm package

## Features

- รองรับ 3 Transcript Formats: Speaker Colon, Timestamp, Structured Agenda
- สกัด: Participants, Topics, Decisions, Action Items
- Flag ปัญหา: No Decision, Conflicting Info, Unassigned
- Export เป็น .docx

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Upload & analyze files |
| GET | `/api/download/:id` | Download analysis as DOCX |
