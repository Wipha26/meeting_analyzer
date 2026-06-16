import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
} from 'docx';
import { MeetingAnalysis, ActionItem } from '../types/index.js';

export async function generateDocx(analyses: MeetingAnalysis[]): Promise<Buffer> {
  const children: Paragraph[] = [];

  // Title
  const exportDate = new Date().toISOString().split('T')[0];
  children.push(
    new Paragraph({
      children: [new TextRun({ text: `Meeting Analysis Report — ${exportDate}`, bold: true, size: 32 })],
      spacing: { after: 400 },
    })
  );

  // Per Meeting Summary
  for (const analysis of analyses) {
    // Meeting filename as heading
    children.push(
      new Paragraph({
        children: [new TextRun({ text: analysis.filename, bold: true, size: 24 })],
        spacing: { before: 200, after: 100 },
      })
    );

    children.push(
      new Paragraph({
        children: [new TextRun({ text: `Format: ${analysis.format_detected}`, italics: true, size: 20 })],
        spacing: { after: 100 },
      })
    );

    // Participants
    children.push(
      new Paragraph({
        children: [new TextRun({ text: 'Participants: ', bold: true }), new TextRun({ text: analysis.participants.join(', ') || 'None detected' })],
        spacing: { after: 50 },
      })
    );

    // Topics
    children.push(
      new Paragraph({
        children: [new TextRun({ text: 'Topics: ', bold: true }), new TextRun({ text: analysis.topics.join(', ') })],
        spacing: { after: 50 },
      })
    );

    // Decisions
    if (analysis.decisions.length > 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: 'Decisions:', bold: true })],
          spacing: { before: 100, after: 50 },
        })
      );
      for (const d of analysis.decisions) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `• [${d.topic}] ${d.text}` })],
            spacing: { after: 30 },
          })
        );
      }
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: 'Decisions: None', italics: true })],
          spacing: { before: 100, after: 50 },
        })
      );
    }

    // Flags
    if (analysis.flags.no_decision || analysis.flags.has_conflict || analysis.flags.has_unassigned) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: '---', bold: true })],
          spacing: { before: 100, after: 50 },
        })
      );
      if (analysis.flags.no_decision) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: 'WARNING: No Decision Made', color: 'CC6600', bold: true })],
            spacing: { after: 30 },
          })
        );
      }
      if (analysis.flags.has_conflict) {
        for (const c of analysis.conflicts) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: `ERROR: ${c.detail}`, color: 'CC0000', bold: true })],
              spacing: { after: 30 },
            })
          );
        }
      }
      if (analysis.flags.has_unassigned) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: 'WARNING: Unassigned Action Items', color: 'CC6600', bold: true })],
            spacing: { after: 30 },
          })
        );
      }
    }

    children.push(new Paragraph({ text: '' }));
  }

  // Action Items Summary
  const allItems = analyses.flatMap(a => a.action_items);
  if (allItems.length > 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: 'Action Items Summary', bold: true, size: 28 })],
        spacing: { before: 200, after: 100 },
      })
    );

    const grouped = new Map<string, ActionItem[]>();
    for (const item of allItems) {
      const owner = item.who || 'Unassigned';
      if (!grouped.has(owner)) grouped.set(owner, []);
      grouped.get(owner)!.push(item);
    }

    for (const [owner, items] of grouped) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `${owner}:`, bold: true })],
          spacing: { before: 100, after: 50 },
        })
      );
      for (const item of items) {
        const status = item.flagged ? ' (Needs Owner)' : '';
        const due = item.when ? ` - Due: ${item.when}` : '';
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `  • ${item.what}${due}${status}` })],
            spacing: { after: 30 },
          })
        );
      }
    }
  }

  const doc = new Document({
    creator: 'Meeting Note Analyzer',
    title: 'Meeting Analysis Report',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
        },
      },
    },
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
