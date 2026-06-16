# Meeting Note Analyzer — Project Specification

**Version:** 1.0.0  
**Last Updated:** 2025-06-10

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Functional Requirements](#3-functional-requirements)
   - 3.1 [Upload](#31-upload)
   - 3.2 [Process](#32-process)
   - 3.3 [Extract](#33-extract)
   - 3.4 [Flag Problem](#34-flag-problem)
   - 3.5 [Display in Browser](#35-display-in-browser)
   - 3.6 [Generate Downloadable File](#36-generate-downloadable-file)
   - 3.7 [Tests](#37-tests)
4. [Non-Functional Requirements](#4-non-functional-requirements)
5. [Supported Transcript Formats](#5-supported-transcript-formats)
6. [Data Models](#6-data-models)
7. [UI/UX Requirements](#7-uiux-requirements)
8. [Error Handling](#8-error-handling)
9. [Acceptance Criteria](#9-acceptance-criteria)

---

## 1. Project Overview

Meeting Note Analyzer คือเครื่องมือ Web Application สำหรับวิเคราะห์และสรุป Meeting Note โดยอัตโนมัติ ผู้ใช้งานสามารถอัปโหลดไฟล์ Meeting Transcript ในรูปแบบ `.txt` เพื่อให้ระบบสกัดข้อมูลสำคัญ ระบุปัญหา และแสดงผลพร้อม Export เป็นไฟล์ MS Word

### Goals

- ลดเวลาการสรุป Meeting Note ด้วยตนเอง
- ระบุ Action Items, การตัดสินใจ และปัญหาที่อาจเกิดขึ้นโดยอัตโนมัติ
- รองรับ Transcript หลายรูปแบบโดยไม่ทำให้ระบบ Crash

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Browser (Frontend)                 │
│  - File Upload UI                                    │
│  - Result Display                                    │
│  - Download Button (.docx)                           │
└───────────────────┬─────────────────────────────────┘
                    │ HTTP (REST API)
┌───────────────────▼─────────────────────────────────┐
│                   Backend Server                     │
│  - File Receiver & Validator                         │
│  - Transcript Format Detector                        │
│  - Extraction Engine                                 │
│  - Flag Problem Analyzer                             │
│  - Word Document Generator                           │
└─────────────────────────────────────────────────────┘
```

### Technology Stack (Recommended)

| Layer       | Technology                               |
| ----------- | ---------------------------------------- |
| Frontend    | React.js / Vanilla JS + HTML/CSS         |
| Backend     | TypeScript (Node.js + Express / Fastify) |
| Extraction  | Rule-based Parser + (Optional) LLM API   |
| Word Export | docx (npm)                               |
| Testing     | Jest + ts-jest                           |

---

## 3. Functional Requirements

### 3.1 Upload

**FR-UP-01 — รองรับการอัปโหลดไฟล์ `.txt`**

- ระบบต้องรองรับการอัปโหลดไฟล์เฉพาะนามสกุล `.txt` เท่านั้น
- หากผู้ใช้เลือกไฟล์ประเภทอื่น ระบบต้องแสดง Error Message และไม่อนุญาตให้อัปโหลด

**FR-UP-02 — อัปโหลดหลายไฟล์พร้อมกัน**

- ผู้ใช้สามารถเลือกไฟล์มากกว่า 1 ไฟล์ในครั้งเดียวผ่าน File Dialog
- ผู้ใช้สามารถ Drag & Drop ไฟล์หลายไฟล์ลงในพื้นที่อัปโหลดได้

**FR-UP-03 — อัปโหลดหลายรอบสะสม**

- ผู้ใช้สามารถอัปโหลดไฟล์ได้หลายครั้ง โดยไฟล์ที่อัปโหลดมาก่อนหน้าจะถูกเก็บไว้ในรายการจนกว่าจะ Submit หรือลบออก
- แสดงรายชื่อไฟล์ที่รออยู่ใน Queue พร้อม Icon ลบรายการ

**FR-UP-04 — ประมวลผลพร้อมกัน (Concurrent Processing)**

- เมื่อ Submit ระบบต้องประมวลผลไฟล์ทั้งหมดใน Queue พร้อมกัน (concurrently)
- แสดง Progress Indicator ระหว่างการประมวลผล

**FR-UP-05 — จำกัดขนาดไฟล์**

- ขนาดไฟล์ต่อ 1 ไฟล์ต้องไม่เกิน 5 MB
- หากเกินขนาด ระบบต้องแจ้ง Error และไม่รวมไฟล์นั้นใน Queue

---

### 3.2 Process

**FR-PR-01 — ปุ่ม Submit**

- มีปุ่ม "Analyze" หรือ "Submit" ที่ใช้สั่งเริ่มกระบวนการประมวลผล
- ปุ่มจะ Active ก็ต่อเมื่อมีไฟล์อย่างน้อย 1 ไฟล์ใน Queue

**FR-PR-02 — ตรวจสอบรูปแบบ Transcript อัตโนมัติ**

- ระบบต้องสามารถตรวจจับรูปแบบ Transcript ได้อย่างน้อย 3 รูปแบบ (ดู Section 5)
- หากตรวจสอบรูปแบบไม่ได้ ให้ใช้ Generic Parser เพื่อไม่ให้ระบบ Crash

**FR-PR-03 — ความทนทานต่อ Error (Fault Tolerance)**

- หากไฟล์ใดไฟล์หนึ่งประมวลผลไม่ได้ ระบบต้อง:
  - แสดง Warning สำหรับไฟล์นั้น
  - ประมวลผลไฟล์อื่นที่เหลือต่อไปได้ตามปกติ
  - ไม่ Crash ทั้งระบบ

---

### 3.3 Extract

ระบบต้องสกัดข้อมูลต่อไปนี้จากแต่ละ Meeting Note:

**FR-EX-01 — หัวข้อที่พูดคุย (Topics Discussed)**

- ระบุและแสดงรายการหัวข้อหรือ Agenda ทั้งหมดที่ปรากฏใน Transcript
- หากมีมากกว่า 1 หัวข้อ ให้แสดงเป็น Ordered List

**FR-EX-02 — ผู้เข้าร่วมประชุม (Participants)**

- ระบุชื่อผู้เข้าร่วมประชุมทั้งหมดจาก Transcript
- รองรับชื่อที่ปรากฏในรูปแบบต่าง ๆ เช่น `Name:`, `[Name]`, `**Name**`

**FR-EX-03 — สรุปโดยรวมแต่ละหัวข้อ (Per-Topic Summary)**

- หากมีการพูดคุยมากกว่า 1 หัวข้อ ให้สร้างสรุปแยกตามหัวข้อ
- สรุปต้องมีความยาวไม่เกิน 5 ประโยค ต่อหัวข้อ

**FR-EX-04 — การตัดสินใจ (Decisions)**

- สกัดประโยคหรือข้อความที่บ่งชี้ถึงการตัดสินใจ เช่น:
  - คำที่บ่งบอก: `decided`, `agreed`, `confirmed`, `approved`, `ตัดสินใจ`, `เห็นด้วย`, `อนุมัติ`
- แสดงรายการการตัดสินใจแยกตามหัวข้อ

**FR-EX-05 — Action Items**

สกัด Action Item โดยต้องระบุองค์ประกอบครบทั้ง 3 ส่วน:

| องค์ประกอบ | คำอธิบาย      | ตัวอย่าง                        |
| ---------- | ------------- | ------------------------------- |
| Who        | ผู้รับผิดชอบ  | John, ทีม Dev                   |
| What       | สิ่งที่ต้องทำ | จัดทำ Test Plan                 |
| When       | กำหนดเวลา     | ภายในวันที่ 15 มิ.ย., by Friday |

> หากองค์ประกอบใดไม่ระบุใน Transcript ให้แสดงเป็น `"ไม่ระบุ"` หรือ `"N/A"`

---

### 3.4 Flag Problem

**FR-FL-01 — ระบุ Meeting ที่ไม่มีการตัดสินใจ (No-Decision Meeting)**

- หากไม่พบข้อความที่บ่งชี้ถึงการตัดสินใจใดเลยในทั้ง Transcript
- ระบบต้องติด Flag `⚠️ No Decision Made` ที่ Meeting นั้น

**FR-FL-02 — ระบุ Action Item ที่ขัดแย้งกัน (Conflicting Action Items)**

- ระบบต้องตรวจสอบว่ามี Action Item ที่มีความขัดแย้ง เช่น:
  - มีการระบุวันที่ 2 วันที่ต่างกันสำหรับงานเดียวกัน (เช่น วัน Go-live มีทั้ง Jan 15 และ Jan 20)
  - มีผู้รับผิดชอบ 2 คนสำหรับงานเดียวกันโดยไม่ได้ตกลง
- ระบบต้องแสดง Flag `⚠️ Conflicting Information` พร้อมระบุรายละเอียดของความขัดแย้ง

**FR-FL-03 — ระบุ Action Item ที่ไม่มีผู้รับผิดชอบ (Unassigned Action Items)**

- หาก Action Item ไม่มี Who ระบุ ต้องแสดงใน Section "Unassigned Action Items" แยกต่างหาก
- ติด Flag `⚠️ No Owner` กับ Action Item นั้น

---

### 3.5 Display in Browser

**FR-DI-01 — Meeting Summary ต่อการประชุม**

แสดงผลแยกตามไฟล์ที่อัปโหลด โดยแต่ละ Meeting ต้องแสดง:

```
┌─────────────────────────────────────────────┐
│ 📋 Meeting: [Filename]                       │
│─────────────────────────────────────────────│
│ 👥 Participants: [Name1, Name2, ...]         │
│─────────────────────────────────────────────│
│ 📌 Topics Discussed:                         │
│   1. [Topic 1]                               │
│   2. [Topic 2]                               │
│─────────────────────────────────────────────│
│ 📝 Summary:                                  │
│   [Topic 1]: [Summary text]                  │
│   [Topic 2]: [Summary text]                  │
│─────────────────────────────────────────────│
│ ✅ Decisions:                                │
│   - [Decision 1]                             │
│─────────────────────────────────────────────│
│ ⚠️ Flags: [No Decision / Conflict detail]    │
└─────────────────────────────────────────────┘
```

**FR-DI-02 — Action Items จัดกลุ่มตามผู้รับผิดชอบ**

แสดง Table หรือ Grouped List โดยจัดกลุ่ม Action Items ตามชื่อผู้รับผิดชอบ (Who):

```
👤 John
  - [ ] จัดทำ Test Plan  →  Due: 15 มิ.ย.
  - [ ] ส่งรายงาน        →  Due: N/A

👤 ทีม Dev
  - [ ] Deploy to Staging  →  Due: by Friday
```

**FR-DI-03 — Section สำหรับปัญหา**

แสดง Section แยกสำหรับ:

- **Unassigned Action Items** — Action Items ที่ไม่มีผู้รับผิดชอบ
- **Conflicting Items** — รายการที่มีข้อมูลขัดแย้ง พร้อมคำอธิบาย

---

### 3.6 Generate Downloadable File

**FR-DL-01 — Export เป็น MS Word (`.docx`)**

- มีปุ่ม "Download as Word" บนหน้า Result
- ไฟล์ที่ได้ต้องมีโครงสร้างเดียวกับที่แสดงบน Browser (FR-DI-01 ถึง FR-DI-03)

**FR-DL-02 — โครงสร้างไฟล์ Word**

ไฟล์ `.docx` ต้องประกอบด้วย Sections ต่อไปนี้ตามลำดับ:

1. Title: `"Meeting Analysis Report — [วันที่ Export]"`
2. Per Meeting Summary (หนึ่ง Section ต่อการประชุม)
   - File Name / Meeting Title
   - Participants
   - Topics
   - Per-Topic Summary
   - Decisions
   - Flags
3. Consolidated Action Items (จัดกลุ่มตาม Owner)
4. Unassigned / Conflicting Items

**FR-DL-03 — ชื่อไฟล์**

ชื่อไฟล์ที่ Download: `meeting_analysis_YYYYMMDD_HHMMSS.docx`

---

### 3.7 Tests

**FR-TS-01 — Unit Test: Action Item ที่ไม่มีผู้รับผิดชอบ**

Test Case ID: `UT-FLAG-001`

| รายการ          | รายละเอียด                                                                              |
| --------------- | --------------------------------------------------------------------------------------- |
| ชื่อ Test       | `test_flag_unassigned_action_item`                                                      |
| Input           | Transcript ที่มี Action Item แต่ไม่ระบุชื่อผู้รับผิดชอบ                                 |
| Expected Output | Action Item ถูก Flag เป็น `no_owner = True`                                             |
| Pass Condition  | Function คืนค่า Action Item ที่มี `owner` เป็น `None` หรือ `"N/A"` และ `flagged = True` |

```python
def test_flag_unassigned_action_item():
    transcript = "Action: Submit the report by next Monday."
    result = extract_action_items(transcript)

    assert len(result) > 0
    assert result[0]["owner"] is None or result[0]["owner"] == "N/A"
    assert result[0]["flagged"] == True
```

---

**FR-TS-02 — Unit Test: Meeting ที่ไม่มีการตัดสินใจ (No-Decision Meeting)**

Test Case ID: `UT-FLAG-002`

| รายการ          | รายละเอียด                                                   |
| --------------- | ------------------------------------------------------------ |
| ชื่อ Test       | `test_no_decision_meeting`                                   |
| Input           | Transcript ที่มีการพูดคุยแต่ไม่มีข้อความที่บ่งชี้การตัดสินใจ |
| Expected Output | Meeting ถูก Flag เป็น `no_decision = True`                   |
| Pass Condition  | Function คืนค่า `has_decision = False`                       |

```python
def test_no_decision_meeting():
    transcript = """
    Alice: We should think about the launch date.
    Bob: I am not sure yet. Let's discuss more next time.
    """
    result = analyze_meeting(transcript)

    assert result["has_decision"] == False
    assert result["flags"]["no_decision"] == True
```

---

**FR-TS-03 — Unit Test: Action Items ที่ขัดแย้งกัน**

Test Case ID: `UT-FLAG-003`

| รายการ          | รายละเอียด                                        |
| --------------- | ------------------------------------------------- |
| ชื่อ Test       | `test_conflicting_action_items`                   |
| Input           | Transcript ที่กล่าวถึงวัน Go-live 2 วันที่ต่างกัน |
| Expected Output | Flag `conflict = True` พร้อม Conflict Detail      |
| Pass Condition  | Function คืนค่า Flag พร้อมระบุข้อมูลที่ขัดแย้ง    |

```python
def test_conflicting_action_items():
    transcript = """
    John: We should go live on January 15.
    Sarah: I thought we agreed on January 20 for the go-live.
    """
    result = analyze_meeting(transcript)

    assert result["flags"]["has_conflict"] == True
    assert len(result["conflicts"]) > 0
```

---

## 4. Non-Functional Requirements

| ID     | รายละเอียด                             | Criteria                                       |
| ------ | -------------------------------------- | ---------------------------------------------- |
| NFR-01 | Performance — การประมวลผลแต่ละไฟล์     | ไม่เกิน 30 วินาที ต่อไฟล์ขนาด 5 MB             |
| NFR-02 | Concurrency — ประมวลผลหลายไฟล์พร้อมกัน | รองรับได้อย่างน้อย 10 ไฟล์พร้อมกัน             |
| NFR-03 | Availability — ระบบต้องไม่ Crash       | หากไฟล์ใด Parse ไม่ได้ ระบบต้องทำงานต่อ        |
| NFR-04 | Usability — UI ต้องใช้งานง่าย          | ผู้ใช้ทั่วไปสามารถใช้งานได้โดยไม่ต้องมี Manual |
| NFR-05 | Browser Compatibility                  | รองรับ Chrome, Firefox, Edge รุ่นล่าสุด        |
| NFR-06 | Encoding                               | รองรับไฟล์ `.txt` encoding UTF-8 และ TIS-620   |

---

## 5. Supported Transcript Formats

ระบบต้องรองรับ Transcript อย่างน้อย 3 รูปแบบต่อไปนี้:

### Format A — Speaker Colon Style

```
Meeting: Project Kickoff
Date: 2025-06-01
Participants: Alice, Bob, Charlie

Alice: Let's start with the timeline.
Bob: I think we need 3 months.
Charlie: Agreed. I will prepare the project plan by June 10.
Decision: Project duration is 3 months.
```

### Format B — Timestamped Style (Teams / Zoom Export)

```
[00:00:05] Alice Johnson: Good morning everyone.
[00:00:10] Bob Smith: Morning. Let's begin.
[00:01:00] Alice Johnson: We decided to go live on January 15.
[00:02:00] Bob Smith: I'll send the report by EOD Friday.
```

### Format C — Structured Agenda Style

```
MEETING MINUTES
Date: June 1, 2025
Attendees: Alice, Bob, Charlie

AGENDA ITEM 1: Budget Review
  - Discussion: Team reviewed Q2 budget.
  - Decision: Budget approved at $50,000.
  - Action: Bob to send invoice by June 7.

AGENDA ITEM 2: Product Launch
  - Discussion: Discussed launch timeline.
  - Decision: None reached.
  - Action: Alice to prepare proposal by June 14.
```

### Fallback — Generic / Unstructured

หากตรวจสอบ Format ไม่ได้ ระบบใช้ Generic Parser ที่อ่านเนื้อหาทั้งหมดและพยายามสกัดข้อมูลด้วย Keyword Matching ต้องไม่ทำให้ระบบ Crash แม้จะได้ผลลัพธ์ที่อาจไม่สมบูรณ์

---

## 6. Data Models

### MeetingNote

```json
{
  "id": "uuid",
  "filename": "meeting_01.txt",
  "format_detected": "FORMAT_A",
  "raw_content": "...",
  "parsed_at": "2025-06-01T10:00:00Z"
}
```

### MeetingAnalysis

```json
{
  "meeting_id": "uuid",
  "participants": ["Alice", "Bob", "Charlie"],
  "topics": ["Timeline", "Budget"],
  "summaries": {
    "Timeline": "The team discussed the project timeline...",
    "Budget": "Budget was reviewed and approved..."
  },
  "decisions": [
    { "topic": "Timeline", "text": "Project duration is 3 months." }
  ],
  "action_items": [
    {
      "id": "ai-001",
      "who": "Bob",
      "what": "Prepare project plan",
      "when": "June 10",
      "flagged": false,
      "flag_reason": null
    }
  ],
  "flags": {
    "no_decision": false,
    "has_conflict": false,
    "has_unassigned": false
  },
  "conflicts": []
}
```

### ActionItem

```json
{
  "id": "ai-001",
  "meeting_id": "uuid",
  "who": "Bob",
  "what": "Prepare project plan",
  "when": "June 10",
  "flagged": false,
  "flag_reason": null
}
```

---

## 7. UI/UX Requirements

### Page: Upload

- พื้นที่ Drag & Drop พร้อม Label ชัดเจน
- แสดง File Queue พร้อม Icon ลบรายการแต่ละไฟล์
- ปุ่ม "Clear All" สำหรับล้าง Queue ทั้งหมด
- ปุ่ม "Analyze" ที่ Disable เมื่อไม่มีไฟล์

### Page: Result

- แสดงผลแยกตาม Meeting (Accordion หรือ Tab)
- Section "Action Items by Owner" แสดงเป็น Grouped List
- Section "Issues & Flags" แสดง Warning Cards สีเหลือง/แดง
- ปุ่ม "Download as Word" ด้านบนหรือด้านล่างผลลัพธ์
- ปุ่ม "Analyze New Files" เพื่อกลับไปหน้า Upload

### Color Coding

| สถานะ                             | สี          |
| --------------------------------- | ----------- |
| ปกติ                              | เขียว (✅)  |
| Warning (No Decision, Unassigned) | เหลือง (⚠️) |
| Error (Conflict)                  | แดง (🔴)    |

---

## 8. Error Handling

| สถานการณ์                     | พฤติกรรมที่คาดหวัง                     |
| ----------------------------- | -------------------------------------- |
| อัปโหลดไฟล์ที่ไม่ใช่ `.txt`   | แสดง Error ทันที ไม่เพิ่มใน Queue      |
| ไฟล์ใหญ่เกิน 5 MB             | แสดง Warning ไม่รวมไฟล์นั้น            |
| Transcript Format จำแนกไม่ได้ | ใช้ Generic Parser ไม่ Crash           |
| ไฟล์เปล่า (0 bytes)           | แสดง Warning "Empty file" ข้ามไฟล์นั้น |
| Server Error ระหว่าง Process  | แสดง Error Message พร้อม Retry Button  |
| Export Word ล้มเหลว           | แสดง Error Message พร้อม Try Again     |

---

## 9. Acceptance Criteria

| ID    | Feature          | Criteria                                                        |
| ----- | ---------------- | --------------------------------------------------------------- |
| AC-01 | Upload           | อัปโหลดไฟล์ `.txt` หลายไฟล์พร้อมกันได้ และแสดงใน Queue          |
| AC-02 | Process          | ประมวลผลไฟล์ทั้งหมดใน Queue พร้อมกันโดยไม่ Crash                |
| AC-03 | Format Detection | ระบบตรวจจับ Format A, B, C ได้ถูกต้อง                           |
| AC-04 | Extract          | แสดง Topics, Participants, Summary, Decisions, Action Items ครบ |
| AC-05 | Flag No Decision | Meeting ที่ไม่มี Decision ถูก Flag ถูกต้อง                      |
| AC-06 | Flag Conflict    | Action Item ที่มีข้อมูลขัดแย้งถูกระบุและแสดงรายละเอียด          |
| AC-07 | Flag Unassigned  | Action Item ที่ไม่มี Owner ถูกแสดงใน Section แยก                |
| AC-08 | Display          | ผลลัพธ์แสดงบน Browser ตาม FR-DI-01 ถึง FR-DI-03                 |
| AC-09 | Download         | Download ไฟล์ `.docx` ได้และเปิดด้วย MS Word ได้ปกติ            |
| AC-10 | Unit Tests       | Unit Test ทั้ง 3 Case ผ่าน (pytest หรือเทียบเท่า)               |
