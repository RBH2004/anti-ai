/**
 * Client-side CSV and JSON parser + automatic prompt column detector
 */

const PREFERRED_COLUMN_NAMES = ['prompt', 'text', 'goal', 'query'];

/**
 * Parse RFC-4180 style CSV text into an array of row objects and header list.
 */
export function parseCSV(csvText) {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, ''); // strip UTF-8 BOM if present

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length === 0) {
    throw new Error('The CSV file appears to be empty.');
  }

  const headers = nonEmptyRows[0].map((h, idx) => {
    const trimmed = h.trim();
    return trimmed || `column_${idx + 1}`;
  });

  const records = [];
  for (let r = 1; r < nonEmptyRows.length; r++) {
    const values = nonEmptyRows[r];
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = values[c] !== undefined ? values[c].trim() : '';
    }
    records.push(obj);
  }

  if (records.length === 0) {
    throw new Error('The CSV file has headers but no data rows.');
  }

  return { headers, records };
}

/**
 * Parse JSON or JSONL text into normalized records + headers.
 */
export function parseJSON(jsonText) {
  const cleaned = jsonText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    throw new Error('The JSON file is empty.');
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Try JSONL (newline-delimited JSON objects)
    const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      throw new Error('Invalid JSON format.');
    }
    parsed = lines.map((line, idx) => {
      try {
        return JSON.parse(line);
      } catch {
        throw new Error(`Invalid JSON syntax on line ${idx + 1}.`);
      }
    });
  }

  let arrayData = null;
  if (Array.isArray(parsed)) {
    arrayData = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const candidateKeys = ['data', 'rows', 'prompts', 'records', 'items', 'examples'];
    for (const key of candidateKeys) {
      if (Array.isArray(parsed[key])) {
        arrayData = parsed[key];
        break;
      }
    }
    if (!arrayData) {
      const firstArrayProp = Object.values(parsed).find((v) => Array.isArray(v));
      if (firstArrayProp) arrayData = firstArrayProp;
    }
  }

  if (!arrayData || arrayData.length === 0) {
    throw new Error('JSON must contain a non-empty array of objects or strings.');
  }

  // Handle array of plain strings
  if (typeof arrayData[0] === 'string') {
    const records = arrayData
      .map((s) => ({ prompt: String(s).trim() }))
      .filter((r) => r.prompt.length > 0);
    return { headers: ['prompt'], records };
  }

  // Collect union of keys across records
  const headerSet = new Set();
  for (const item of arrayData) {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      Object.keys(item).forEach((k) => headerSet.add(k));
    }
  }

  const headers = Array.from(headerSet);
  if (headers.length === 0) {
    throw new Error('No object fields found in the JSON dataset.');
  }

  const records = arrayData
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map((item) => {
      const normalized = {};
      for (const h of headers) {
        const val = item[h];
        if (val === null || val === undefined) {
          normalized[h] = '';
        } else if (typeof val === 'string') {
          normalized[h] = val;
        } else {
          normalized[h] = JSON.stringify(val);
        }
      }
      return normalized;
    });

  return { headers, records };
}

/**
 * Automatically detect the most likely prompt column:
 * 1. Exact case-insensitive match for prompt, text, goal, query
 * 2. Partial match containing prompt/text/goal/query
 * 3. Longest average string length column
 */
export function detectPromptColumn(headers, records) {
  if (!headers || headers.length === 0) return '';

  const lowerMap = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  for (const preferred of PREFERRED_COLUMN_NAMES) {
    if (lowerMap.has(preferred)) {
      return lowerMap.get(preferred);
    }
  }

  for (const preferred of PREFERRED_COLUMN_NAMES) {
    const partial = headers.find((h) => h.toLowerCase().includes(preferred));
    if (partial) return partial;
  }

  // Fallback: longest average string length across sample rows
  const sampleSize = Math.min(records.length, 100);
  let bestHeader = headers[0];
  let bestAvgLen = -1;

  for (const h of headers) {
    let totalLen = 0;
    for (let i = 0; i < sampleSize; i++) {
      const val = records[i]?.[h];
      if (typeof val === 'string') {
        totalLen += val.trim().length;
      }
    }
    const avg = totalLen / Math.max(1, sampleSize);
    if (avg > bestAvgLen) {
      bestAvgLen = avg;
      bestHeader = h;
    }
  }

  return bestHeader;
}

/**
 * Parse a File object (.csv or .json)
 */
export async function parseDatasetFile(file) {
  const fileName = file.name || 'dataset';
  const lower = fileName.toLowerCase();
  const content = await file.text();

  let parsed;
  if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
    parsed = parseJSON(content);
  } else if (lower.endsWith('.csv')) {
    parsed = parseCSV(content);
  } else {
    // Auto-sniff JSON vs CSV
    const trimmed = content.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      parsed = parseJSON(content);
    } else {
      parsed = parseCSV(content);
    }
  }

  const defaultColumn = detectPromptColumn(parsed.headers, parsed.records);
  return {
    fileName,
    headers: parsed.headers,
    records: parsed.records,
    defaultColumn,
  };
}
