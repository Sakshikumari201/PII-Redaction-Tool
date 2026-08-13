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

const countOccurrences = (haystack, needle) => {
  if (!needle) return 0;
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count++;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
};

const originalText = extractText('sample_prospectus.docx');
const redactedText = extractText('redacted_output.docx');

const groundTruthPii = [
  { type: 'NAME', value: 'Rashi Patil' },
  { type: 'NAME', value: 'Rohan Dey' },
  { type: 'NAME', value: 'Vikram Malhotra' },
  { type: 'NAME', value: 'Ananya Sharma' },
  { type: 'EMAIL', value: 'rashhi.patil@gmail.com' },
  { type: 'EMAIL', value: 'rohan.dey@gmail.com' },
  { type: 'EMAIL', value: 'v.malhotra@techcorp.io' },
  { type: 'EMAIL', value: 'ananya.sharma@apexfinancial.com' },
  { type: 'PHONE', value: '+91 9876543210' },
  { type: 'PHONE', value: '+91 9812345678' },
  { type: 'PHONE', value: '+1-555-019-2834' },
  { type: 'COMPANY', value: 'TechCorp Solutions Ltd' },
  { type: 'COMPANY', value: 'Acme Innovations Inc' },
  { type: 'ADDRESS', value: '123 MG Road, Bengaluru, Karnataka 560001' },
  { type: 'ADDRESS', value: '742 Evergreen Terrace, Springfield, OR 97477' },
  { type: 'ADDRESS', value: '450 Lexington Ave, New York, NY 10017' },
  { type: 'SSN', value: '123-45-6789' },
  { type: 'SSN', value: '987-65-4321' },
  { type: 'CREDIT_CARD', value: '4532-7198-2341-9012' },
  { type: 'CREDIT_CARD', value: '5412-7512-3412-8901' },
  { type: 'DOB', value: '15/08/1978' },
  { type: 'DOB', value: '1992-08-15' },
  { type: 'DOB', value: '12/04/1990' },
  { type: 'IP', value: '192.168.1.105' },
  { type: 'IP', value: '10.0.4.21' }
];

let tp = 0;
let fn = 0;

groundTruthPii.forEach(({ type, value }) => {
  const expectedCount = countOccurrences(originalText, value);
  const leakedCount = countOccurrences(redactedText, value);
  tp += expectedCount - leakedCount;
  fn += leakedCount;

  if (leakedCount > 0) {
    console.log(`Missed PII (${type}) ${leakedCount}/${expectedCount}: ${value}`);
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
console.log(`Total PII Target Instances: ${tp + fn}`);
console.log(`True Positives (TP): ${tp}`);
console.log(`False Positives (FP): ${fp}`);
console.log(`False Negatives (FN): ${fn}`);
console.log(`True Negatives (TN): ${tn}`);
console.log(`Recall: ${(recall * 100).toFixed(2)}%`);
console.log(`Precision: ${(precision * 100).toFixed(2)}%`);
console.log(`Accuracy: ${(accuracy * 100).toFixed(2)}%`);
console.log(`F1 Score: ${(f1 * 100).toFixed(2)}%`);
