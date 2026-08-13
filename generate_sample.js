const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } = require('docx');

async function createSampleDoc() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: "RED HERRING PROSPECTUS & INCIDENT TICKET LOG",
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            text: "CONFIDENTIAL DOCUMENT - FOR INTERNAL EVALUATION ONLY",
            heading: HeadingLevel.HEADING_3,
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun({ text: "This prospectus details key stakeholders and ticket logs for ", bold: true }),
              new TextRun({ text: "TechCorp Solutions Ltd", bold: true }),
              new TextRun({ text: " and its partner " }),
              new TextRun({ text: "Acme Innovations Inc", bold: true }),
              new TextRun({ text: "." }),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            text: "Key Stakeholders Contact Information",
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Primary Auditor: " }),
              new TextRun({ text: "Rashi Patil", bold: true }),
              new TextRun({ text: " (Email: rashhi.patil@gmail.com, Phone: +91 9876543210)." }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Compliance Officer: " }),
              new TextRun({ text: "Rohan Dey", bold: true }),
              new TextRun({ text: " (Email: rohan.dey@gmail.com, Phone: +91 9812345678)." }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Managing Director: " }),
              new TextRun({ text: "Vikram Malhotra", bold: true }),
              new TextRun({ text: " (Email: v.malhotra@techcorp.io, DOB: 15/08/1978)." }),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            text: "Corporate Office Locations",
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            text: "Headquarters: 123 MG Road, Bengaluru, Karnataka 560001",
          }),
          new Paragraph({
            text: "US Branch: 742 Evergreen Terrace, Springfield, OR 97477",
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            text: "Support Ticket Log & Incident Audit",
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Ticket #1042: Submitted by " }),
              new TextRun({ text: "Rashi Patil", bold: true }),
              new TextRun({ text: " regarding account authorization failure. User IP: 192.168.1.105. User SSN registered: 123-45-6789. Verified Date of Birth: 1992-08-15." }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Ticket #1043: Payment processing issue reported by " }),
              new TextRun({ text: "Rohan Dey", bold: true }),
              new TextRun({ text: ". Email notification sent to rohan.dey@gmail.com. Transaction linked to credit card: 4532-7198-2341-9012." }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Ticket #1044: System access log anomaly from server IP 10.0.4.21. Attending engineer: " }),
              new TextRun({ text: "Ananya Sharma", bold: true }),
              new TextRun({ text: " (ananya.sharma@apexfinancial.com). Emergency contact phone: +1-555-019-2834. Corporate billing address: 450 Lexington Ave, New York, NY 10017." }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Ticket #1045: Refund request processed for client " }),
              new TextRun({ text: "Rashi Patil", bold: true }),
              new TextRun({ text: ". Direct deposit linked to card 5412-7512-3412-8901 and SSN 987-65-4321. DOB recorded as 12/04/1990." }),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            text: "Summary of Non-PII Reference Data",
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            text: "Order ID: ORD-992831. System Code: SYS-7712. Status: COMPLETED. Resolution Time: 45 minutes.",
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('sample_prospectus.docx', buffer);
  console.log('Sample sample_prospectus.docx created successfully.');
}

createSampleDoc().catch(err => console.error(err));
