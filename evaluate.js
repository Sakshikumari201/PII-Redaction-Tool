const AdmZip = require('adm-zip');

const extractText = (docPath) => {
  const zip = new AdmZip(docPath);
  const xmlContent = zip.getEntries().find(e => e.entryName === 'word/document.xml').getData().toString('utf-8');
  const textChunks = [];
  const regex = /<w:t(?:\s+[^>]*)?>([^<]*)<\/w:t>/g;
  let match;
  while ((match = regex.exec(xmlContent)) !== null) {
    if (match[1]) textChunks.push(match[1]);
  }
  return textChunks.join('\n');
};

const originalText = extractText('sample_prospectus.docx');
const redactedText = extractText('redacted_output.docx');

const originalPiiList = [
  // Full Names
  "Rashi Patil", "Rashi Patil", "Rashi Patil", "Rohan Dey", "Rohan Dey", "Vikram Malhotra", "Ananya Sharma",
  // Email Addresses
  "rashhi.patil@gmail.com", "rohan.dey@gmail.com", "v.malhotra@techcorp.io", "rohan.dey@gmail.com", "ananya.sharma@apexfinancial.com",
  // Phone Numbers
  "+91 9876543210", "+91 9812345678", "+1-555-019-2834",
  // Company Names
  "TechCorp Solutions Ltd", "Acme Innovations Inc",
  // Addresses
  "123 MG Road, Bengaluru, Karnataka 560001", "742 Evergreen Terrace, Springfield, OR 97477", "450 Lexington Ave, New York, NY 10017",
  // SSNs
  "123-45-6789", "987-65-4321",
  // Credit Cards
  "4532-7198-2341-9012", "5412-7512-3412-8901",
  // DOBs
  "15/08/1978", "1992-08-15", "12/04/1990",
  // IP Addresses
  "192.168.1.105", "10.0.4.21"
];

let tp = 0;
let fn = 0;

originalPiiList.forEach(pii => {
  if (!redactedText.includes(pii)) {
    tp++;
  } else {
    fn++;
    console.log(`Missed PII (False Negative): ${pii}`);
  }
});

// Non-PII elements that should NOT be redacted
const nonPiiElements = ["ORD-992831", "SYS-7712", "COMPLETED", "45 minutes", "Ticket #1042", "Ticket #1043", "Ticket #1044", "Ticket #1045"];
let fp = 0;
let tn = 0;

nonPiiElements.forEach(item => {
  if (!redactedText.includes(item)) {
    fp++;
    console.log(`Over-redacted Non-PII (False Positive): ${item}`);
  } else {
    tn++;
  }
});

const precision = tp / (tp + fp);
const recall = tp / (tp + fn);
const accuracy = (tp + tn) / (tp + tn + fp + fn);
const f1 = (2 * precision * recall) / (precision + recall);

console.log("\n=== EVALUATION REPORT METRICS ===");
console.log(`Total PII Target Instances: ${originalPiiList.length}`);
console.log(`True Positives (TP): ${tp}`);
console.log(`False Positives (FP): ${fp}`);
console.log(`False Negatives (FN): ${fn}`);
console.log(`True Negatives (TN): ${tn}`);
console.log(`Recall: ${(recall * 100).toFixed(2)}%`);
console.log(`Precision: ${(precision * 100).toFixed(2)}%`);
console.log(`Accuracy: ${(accuracy * 100).toFixed(2)}%`);
console.log(`F1 Score: ${(f1 * 100).toFixed(2)}%`);
