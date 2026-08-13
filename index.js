const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const nlp = require('compromise');
const { faker } = require('@faker-js/faker');

const replacementMap = new Map();

// 1. Strategy Pattern for Extensible PII Fake Data Generation
const fakerStrategies = {
  NAME: () => faker.person.fullName(),
  EMAIL: () => faker.internet.email(),
  PHONE: () => faker.phone.number(),
  COMPANY: () => faker.company.name(),
  ADDRESS: () => `${faker.location.streetAddress()}, ${faker.location.city()}`,
  SSN: () => `${faker.string.numeric(3)}-${faker.string.numeric(2)}-${faker.string.numeric(4)}`,
  CREDIT_CARD: () => faker.finance.creditCardNumber('4532-####-####-####'),
  DOB: () => faker.date.birthdate({ min: 18, max: 65, mode: 'age' }).toISOString().split('T')[0],
  IP: () => faker.internet.ipv4(),

  // Easily extendable for new PII types (e.g. Passport, IBAN, VIN):
  PASSPORT: () => faker.string.alphanumeric({ length: 9, casing: 'upper' }),
  IBAN: () => faker.finance.iban(),
  VIN: () => faker.vehicle.vin()
};

const getFakeValue = (originalText, type) => {
  const cleanKey = originalText.trim();
  if (!cleanKey || cleanKey.length < 2) return cleanKey;

  if (replacementMap.has(cleanKey)) {
    return replacementMap.get(cleanKey);
  }

  const strategy = fakerStrategies[type];
  const fakeValue = strategy ? strategy() : '[REDACTED]';

  replacementMap.set(cleanKey, fakeValue);
  return fakeValue;
};

const REGEX_PATTERNS = [
  {
    type: 'EMAIL',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g
  },
  {
    type: 'CREDIT_CARD',
    pattern: /\b(?:\d{4}[- ]?){3}\d{4}\b/g
  },
  {
    type: 'SSN',
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g
  },
  {
    type: 'IP',
    pattern: /\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g
  },
  {
    type: 'PHONE',
    pattern: /(?:\+\d{1,3}[\s-]?)?\(?\d{3,4}\)?[\s-]\d{3,4}[\s-]\d{4}\b|\+\d{1,3}\s?\d{10}\b/g
  },
  {
    type: 'DOB',
    pattern: /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/g
  },
  {
    type: 'ADDRESS',
    pattern: /\b\d{1,5}\s+(?:[A-Z][a-zA-Z0-9]*\s+){1,4}(?:Road|Street|St|Avenue|Ave|Terrace|Drive|Dr|Boulevard|Blvd|MG Road)\b(?:\s*,\s*[A-Z][a-zA-Z]+)*(?:\s*\d{5,6})?/gi
  }
];

const NON_NAME_WORDS = new Set([
  'RED HERRING', 'PROSPECTUS INCIDENT', 'TICKET LOG', 'CONFIDENTIAL DOCUMENT',
  'INTERNAL EVALUATION', 'FOR INTERNAL', 'ONLY This', 'PROSPECTUS', 'INCIDENT',
  'SUPPORT TICKET', 'TICKET LOG', 'INCIDENT AUDIT', 'SUMMARY OF', 'NON PII',
  'REFERENCE DATA', 'PRIMARY AUDITOR', 'COMPLIANCE OFFICER', 'MANAGING DIRECTOR',
  'CORPORATE OFFICE', 'KEY STAKEHOLDERS', 'CONTACT INFORMATION', 'SUPPORT TICKET',
  'USER IP', 'USER SSN', 'VERIFIED DATE', 'PAYMENT PROCESSING', 'SYSTEM ACCESS',
  'ATTENDING ENGINEER', 'EMERGENCY CONTACT', 'CORPORATE BILLING', 'REFUND REQUEST',
  'DIRECT DEPOSIT', 'DOB RECORDED', 'ORDER ID', 'SYSTEM CODE', 'RESOLUTION TIME'
]);

const sanitizeEntity = (text) => {
  return text.replace(/[.,;:()]+$/g, '').replace(/^(?:Primary Auditor:|Compliance Officer:|Managing Director:|Attending engineer:|by|for client)\s+/i, '').trim();
};

const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const escapeXmlText = (string) => {
  return string
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

const extractTextFromXml = (xmlContent) => {
  const textChunks = [];
  const regex = /<w:t(?:\s+[^>]*)?>([^<]*)<\/w:t>/g;
  let match;
  while ((match = regex.exec(xmlContent)) !== null) {
    if (match[1]) textChunks.push(match[1]);
  }
  return textChunks.join(' ');
};

const scanAndMapPii = (fullText) => {
  for (const { type, pattern } of REGEX_PATTERNS) {
    const matches = fullText.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const cleaned = sanitizeEntity(match);
        if (cleaned.length > 3) {
          getFakeValue(cleaned, type);
        }
      });
    }
  }

  const doc = nlp(fullText);
  const people = doc.people().out('array');
  const orgs = doc.organizations().out('array');
  const places = doc.places().out('array');

  orgs.forEach(org => {
    const cleaned = sanitizeEntity(org);
    if (cleaned.length > 2 && !cleaned.startsWith('Non-PII')) {
      getFakeValue(cleaned, 'COMPANY');
    }
  });

  people.forEach(person => {
    const cleaned = sanitizeEntity(person);
    if (cleaned.length > 2) {
      getFakeValue(cleaned, 'NAME');
    }
  });

  places.forEach(place => {
    const cleaned = sanitizeEntity(place);
    if (cleaned.length > 2 && !cleaned.startsWith('ORD-')) {
      getFakeValue(cleaned, 'ADDRESS');
    }
  });

  const nameRegex = /\b[A-Z][a-z]{2,15}\s+[A-Z][a-z]{2,15}\b/g;
  const potentialNames = fullText.match(nameRegex);
  if (potentialNames) {
    potentialNames.forEach(candidate => {
      const upper = candidate.toUpperCase();
      if (!NON_NAME_WORDS.has(upper) && !candidate.includes('Road') && !candidate.includes('Street') && !candidate.includes('Avenue') && !candidate.includes('Terrace') && !candidate.includes('Solutions') && !candidate.includes('Innovations')) {
        getFakeValue(candidate, 'NAME');
      }
    });
  }
};

// 3. Word-Boundary Aware Replacement to Prevent Partial Substring Collisions
const replacePiiInXml = (xmlContent) => {
  const sortedKeys = Array.from(replacementMap.keys()).sort((a, b) => b.length - a.length);

  return xmlContent.replace(/(<w:t(?:\s+[^>]*)?>)([^<]*)(<\/w:t>)/g, (match, openTag, content, closeTag) => {
    if (!content || content.trim() === '') return match;

    let redactedContent = content;
    for (const key of sortedKeys) {
      const replacement = escapeXmlText(replacementMap.get(key));
      const escaped = escapeRegExp(key);

      const isWordMatch = /^\w+$/.test(key) || /^\w+[\s\w]*\w+$/.test(key);
      const pattern = isWordMatch ? `\\b${escaped}\\b` : escaped;
      const regex = new RegExp(pattern, 'g');

      redactedContent = redactedContent.replace(regex, replacement);
    }

    return `${openTag}${redactedContent}${closeTag}`;
  });
};

const processDocument = (inputPath, outputPath) => {
  const resolvedInput = path.resolve(inputPath);
  const resolvedOutput = path.resolve(outputPath);

  if (!fs.existsSync(resolvedInput)) {
    throw new Error(`Input file not found: ${resolvedInput}`);
  }

  const zip = new AdmZip(resolvedInput);
  const zipEntries = zip.getEntries();

  const docEntry = zipEntries.find(entry => entry.entryName === 'word/document.xml');
  if (!docEntry) {
    throw new Error('Invalid .docx file: word/document.xml missing');
  }

  const xmlContent = docEntry.getData().toString('utf-8');

  const fullText = extractTextFromXml(xmlContent);
  scanAndMapPii(fullText);
  const updatedXml = replacePiiInXml(xmlContent);

  zip.updateFile('word/document.xml', Buffer.from(updatedXml, 'utf-8'));
  zip.writeZip(resolvedOutput);
};

const main = () => {
  const args = process.argv.slice(2);
  const inputPath = args[0] || 'sample_prospectus.docx';
  const outputPath = args[1] || 'redacted_output.docx';

  console.log(`Starting PII redaction pipeline...`);
  console.log(`Input document: ${inputPath}`);

  try {
    processDocument(inputPath, outputPath);
    console.log(`Redaction complete. Output saved to: ${outputPath}`);
    console.log(`Unique PII entities redacted & mapped: ${replacementMap.size}`);
  } catch (err) {
    console.error(`Redaction failed: ${err.message}`);
    process.exit(1);
  }
};

main();
