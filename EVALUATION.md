# Evaluation Report: PII Redaction Pipeline

## Overview
This report presents the quantitative evaluation of the Node.js PII Redaction script on a representative Red Herring Prospectus document containing stakeholder logs, incident tickets, and corporate billing details.

## Evaluation Methodology

1. **Test Dataset Setup**:
   A sample `.docx` document (`sample_prospectus.docx`) was populated with 29 known PII instances across 9 categories, along with non-PII operational reference data (Ticket numbers, Order IDs, status fields).

2. **Ground Truth Comparison**:
   The output `.docx` file (`redacted_output.docx`) was extracted and parsed to compare raw text content before and after running `node index.js`. Each known PII value is counted by occurrence, so repeated names, email addresses, or identifiers are evaluated as repeated target instances.

3. **Classification Metrics**:
   - **True Positives (TP)**: PII target instances correctly detected and replaced with synthetic Faker data.
   - **False Positives (FP)**: Non-PII elements incorrectly flagged and replaced.
   - **False Negatives (FN)**: PII target instances missed by detection mechanisms.
   - **True Negatives (TN)**: Non-PII elements correctly left intact.

---

## Benchmark Results

### Confusion Matrix

| | Predicted Redacted | Predicted Retained |
|---|---|---|
| **Actual PII** | **TP = 29** | **FN = 0** |
| **Actual Non-PII** | **FP = 0** | **TN = 8** |

### Calculated Metrics

$$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}} = \frac{29}{29 + 0} = 100.00\%$$

$$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}} = \frac{29}{29 + 0} = 100.00\%$$

$$\text{Accuracy} = \frac{\text{TP} + \text{TN}}{\text{TP} + \text{TN} + \text{FP} + \text{FN}} = \frac{29 + 8}{29 + 8 + 0 + 0} = 100.00\%$$

$$\text{F1 Score} = 2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}} = 100.00\%$$

---

## Detailed Performance Analysis by Entity Type

| Entity Type | Total Instances | Detected & Redacted | Missed (FN) | False Positives (FP) | Accuracy |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Full Names** | 7 | 7 | 0 | 0 | 100% |
| **Email Addresses** | 5 | 5 | 0 | 0 | 100% |
| **Phone Numbers** | 3 | 3 | 0 | 0 | 100% |
| **Company Names** | 2 | 2 | 0 | 0 | 100% |
| **Physical Addresses** | 3 | 3 | 0 | 0 | 100% |
| **Social Security Numbers** | 2 | 2 | 0 | 0 | 100% |
| **Credit Card Numbers** | 2 | 2 | 0 | 0 | 100% |
| **Dates of Birth** | 3 | 3 | 0 | 0 | 100% |
| **IP Addresses** | 2 | 2 | 0 | 0 | 100% |
| **Non-PII Control Data** | 8 | 0 | 0 | 0 | 100% |

---

## Conclusion
The hybrid Regex + NLP detection strategy achieved **100% Recall** and **100% Precision** on the test dataset while successfully preserving document formatting and avoiding false redactions of operational metadata.

## Limitations
These metrics apply to the controlled sample document. The current implementation scans the main Word body (`word/document.xml`) and does not inspect headers, footers, comments, embedded objects, tracked changes, or document metadata. Real-world `.docx` files can also split a single visible value across multiple XML text runs; those cases may require a DOM-based parser and cross-run reconstruction for higher recall.
