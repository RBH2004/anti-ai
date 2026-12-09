function parseCsv(content) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];

    if (quoted) {
      if (char === '"' && content[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = '';
      if (char === '\r' && content[i + 1] === '\n') i++;
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error('Invalid CSV format: unterminated quoted field.');
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (rows.length === 0) throw new Error('The CSV file appears to be empty.');

  const headers = rows[0].map((header, index) => header.trim() || `column_${index + 1}`);
  const records = rows.slice(1).map((cells) =>
    Object.fromEntries(headers.map((header, index) => [header, (cells[index] || '').trim()]))
  );
  if (records.length === 0) throw new Error('The CSV file has headers but no data rows.');
  return { headers, records };
}

function parseJson(content) {
  const cleaned = content.replace(/^\uFEFF/, '').trim();
  if (!cleaned) throw new Error('The JSON file is empty.');

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const lines = cleaned.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length === 0) throw new Error('Invalid JSON format.');
    parsed = lines.map((line, index) => {
      try {
        return JSON.parse(line);
      } catch {
        throw new Error(`Invalid JSON syntax on line ${index + 1}.`);
      }
    });
  }

  let items = Array.isArray(parsed) ? parsed : null;
  if (!items && parsed && typeof parsed === 'object') {
    const knownKeys = ['data', 'rows', 'prompts', 'records', 'items', 'examples'];
    const key = knownKeys.find((name) => Array.isArray(parsed[name]));
    items = key ? parsed[key] : Object.values(parsed).find(Array.isArray);
  }
  if (!items || items.length === 0) {
    throw new Error('JSON must contain a non-empty array of objects or strings.');
  }

  if (typeof items[0] === 'string') {
    const records = items
      .filter((item) => typeof item === 'string' && item.trim())
      .map((prompt) => ({ prompt: prompt.trim() }));
    return { headers: ['prompt'], records };
  }

  const headers = [...new Set(items.flatMap((item) =>
    item && typeof item === 'object' && !Array.isArray(item) ? Object.keys(item) : []
  ))];
  if (headers.length === 0) throw new Error('No object fields found in the JSON dataset.');

  const records = items
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map((item) => Object.fromEntries(headers.map((header) => {
      const value = item[header];
      return [header, value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value)];
    })));
  return { headers, records };
}

function findDefaultColumn(headers, records) {
  const preferred = ['prompt', 'text', 'goal', 'query'];
  const lowerMap = new Map(headers.map((header) => [header.toLowerCase().trim(), header]));
  for (const name of preferred) {
    if (lowerMap.has(name)) return lowerMap.get(name);
  }
  for (const name of preferred) {
    const match = headers.find((header) => header.toLowerCase().includes(name));
    if (match) return match;
  }

  const sample = records.slice(0, 100);
  return headers.reduce((best, header) => {
    const length = sample.reduce((total, record) => total + String(record[header] || '').trim().length, 0);
    const average = length / Math.max(1, sample.length);
    return average > best.average ? { header, average } : best;
  }, { header: headers[0], average: -1 }).header;
}

export function parseDatasetText(fileName, content) {
  const isJson = /\.(json|jsonl)$/i.test(fileName || '') ||
    (content.trimStart().startsWith('[') || content.trimStart().startsWith('{'));
  const { headers, records } = isJson ? parseJson(content) : parseCsv(content.replace(/^\uFEFF/, ''));
  return {
    fileName,
    headers,
    records,
    defaultColumn: findDefaultColumn(headers, records),
  };
}

export async function parseDatasetFile(file) {
  return parseDatasetText(file.name || 'dataset.csv', await file.text());
}
