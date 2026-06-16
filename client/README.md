# Client — Meeting Note Analyzer UI

React frontend สำหรับ Meeting Note Analyzer

## Setup

```bash
pnpm install
pnpm dev        # Development server (port 3001)
pnpm build      # Build for production
pnpm preview    # Preview production build
```

## Features

- **File Upload:** Drag & drop หรือ click to browse (.txt files)
- **File Queue:** แสดงไฟล์ที่เลือก, ลบได้ทีละไฟล์
- **Analysis Results:** Accordion view แสดงผลแต่ละ meeting
- **Action Items:** จัดกลุ่มตาม Owner
- **Flags:** แสดง warning/error cards
- **Download:** Export เป็น DOCX

## Components

| Component | Description |
|-----------|-------------|
| `FileUploader` | Drag & drop upload area |
| `FileQueue` | แสดงไฟล์ที่เลือก |
| `MeetingResult` | แสดงผล analysis |
| `ActionItemsByOwner` | Action items จัดกลุ่มตาม owner |
| `FlagCards` | Warning/error cards |

## API Proxy

Vite dev server proxy `/api/*` requests ไปยัง backend ที่ `http://localhost:3003`

## State Management

ใช้ `useMeetingAnalysis` hook จัดการ:
- `analyses` — ผลการวิเคราะห์
- `warnings` — warnings จากไฟล์ที่มีปัญหา
- `isLoading` — loading state
- `error` — error messages
