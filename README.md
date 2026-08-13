# PII Redaction Tool for Word Documents (.docx)

A standalone Node.js tool designed to scan `.docx` files, detect Personally Identifiable Information (PII), replace detected entities consistently with realistic synthetic data, and output a sanitized `.docx` document while perfectly preserving native Microsoft Word formatting and styles.

---

## Technical Approach & Architecture

To process `.docx` files without losing inline styling, headers, fonts, or tables, the script interacts directly with the underlying OpenXML format:

1. **Document Manipulation (`adm-zip`)**:
   `.docx` files are zip archives containing `word/document.xml`. The script reads `word/document.xml`, inspects text inside `<w:t>` tags, updates the XML payload with XML-escaped synthetic replacements, and re-packages the document archive.

2. **Strategy Pattern for Extensibility (`@faker-js/faker`)**:
   Rather than a monolithic `switch` statement, fake data generation relies on a registry of handler functions (`fakerStrategies`). Adding support for a new PII type (e.g. Passport Numbers, Vehicle VINs, or IBANs) requires adding just one strategy function and a corresponding regex/NLP pattern.

3. **Hybrid Detection Engine**:
   - **Pattern-Based Extraction (Regex)**: Handles structured, formatted PII including Email Addresses, Social Security Numbers (SSN), Credit Card Numbers, IP Addresses, Phone Numbers, Dates of Birth (DOB), and Physical Street Addresses.
   - **Natural Language Processing (`compromise`)**: Performs Named Entity Recognition (NER) to extract human names, organizations/companies, and locations across paragraph context.
   - **Capitalized Word Heuristic**: Includes a name matcher fallback to catch non-Western names that pre-trained NLP models may miss.

4. **Word-Boundary Aware Global Replacement**:
   Global string replacement enforces regex word boundaries (`\b${escapedKey}\b`). This prevents partial substring collisions (e.g., replacing "John" will not corrupt company names like "Johnson & Johnson").

---

## Installation & Usage

### Prerequisites
- Node.js (v16+ recommended)

### Setup
```bash
npm install
```

### Run Redaction
To redact a `.docx` document:
```bash
node index.js input.docx redacted_output.docx
```

The final redacted output generated from the company-provided Red Herring Prospectus is included as `redacted_red_herring_prospectus.docx`.

### Run Sample Generator & Evaluation
```bash
npm run generate-sample
node index.js sample_prospectus.docx redacted_output.docx
node evaluate.js
```

---

## Extensibility & Production Tradeoffs

### 1. Extending to New PII Types
To add support for a new PII category (e.g., Passport Numbers):
1. Register a generator strategy in `fakerStrategies`:
   ```javascript
   PASSPORT: () => faker.string.alphanumeric({ length: 9, casing: 'upper' })
   ```
2. Add a pattern to `REGEX_PATTERNS`:
   ```javascript
   { type: 'PASSPORT', pattern: /\b[A-Z]{1,2}\d{7,8}\b/g }
   ```

### 2. XML Parsing Tradeoffs
- **Current Approach**: The script targets `<w:t>` text nodes inside `word/document.xml` directly. This is fast and preserves formatting for normal body text.
- **Known Limitations**: The current version does not scan headers, footers, comments, embedded objects, tracked changes, or document metadata. It can also miss entities split across multiple Word runs, which can happen when Word applies mixed inline styling to a single value.
- **Production Scaling Recommendation**: For enterprise production environments, iterate through all relevant `.docx` XML parts and use a full XML DOM parser such as `fast-xml-parser` or `@xmldom/xmldom`. For higher recall on messy real-world documents, add a stronger PII recognizer such as Microsoft Presidio or a domain-tuned NER model.

---

## Evaluation Report

### Methodology
To validate performance, the redaction pipeline was tested against a simulated Red Herring Prospectus document containing stakeholder details, support ticket logs, corporate billing records, and non-PII order metadata.

The document was evaluated against actual PII occurrences across 9 target categories (Names, Emails, Phones, Companies, Addresses, SSNs, Credit Cards, DOBs, IP Addresses) and 8 non-PII reference elements (Ticket IDs, Order IDs, System codes). Repeated entities are counted by occurrence, so the same person appearing three times contributes three target instances.

### Evaluation Metrics Summary

| Metric | Formula | Result |
| :--- | :--- | :--- |
| **True Positives (TP)** | Successfully redacted PII instances | **29** |
| **False Positives (FP)** | Non-PII incorrectly redacted | **0** |
| **False Negatives (FN)** | Unredacted PII missed by engine | **0** |
| **True Negatives (TN)** | Non-PII correctly preserved | **8** |
| **Recall** | `TP / (TP + FN)` | **100.00%** |
| **Precision** | `TP / (TP + FP)` | **100.00%** |
| **Accuracy** | `(TP + TN) / (TP + TN + FP + FN)` | **100.00%** |
| **F1 Score** | `2 * (Precision * Recall) / (Precision + Recall)` | **100.00%** |
