import { getSheetsClient } from './client';

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;
const SHEET_TAB = process.env.GOOGLE_SHEETS_TAB || 'Sheet1';

export type Row = Record<string, string> & { _rowNumber: number };

function colToA1(colIdx: number) {
  let s = '';
  let n = colIdx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

async function getSheetId(): Promise<number> {
  const sheets = getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const sheet = meta.data.sheets?.find(s => s.properties?.title === SHEET_TAB);
  if (!sheet?.properties?.sheetId && sheet?.properties?.sheetId !== 0) {
    throw new Error(`Cannot find sheetId for tab '${SHEET_TAB}'`);
  }
  return sheet.properties.sheetId as number;
}

export async function deleteRow(rowNumber: number) {
  if (rowNumber < 2) throw new Error('Row number must be >= 2');
  const sheetId = await getSheetId();
  const sheets = getSheetsClient();
  const startIndex = rowNumber - 1; // zero-based
  const endIndex = rowNumber;       // exclusive
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: { sheetId, dimension: 'ROWS', startIndex, endIndex }
          }
        }
      ]
    }
  });
}

export async function getHeaders(): Promise<string[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!1:1`,
    majorDimension: 'ROWS',
  });
  const headers = (res.data.values?.[0] ?? []).map((h: string) => h.trim());
  return headers;
}

export async function listRows(): Promise<{ headers: string[]; rows: Row[] }> {
  const sheets = getSheetsClient();
  const headers = await getHeaders();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!A2:ZZ`,
    majorDimension: 'ROWS',
  });
  const rows: Row[] = (res.data.values ?? []).map((r: string[], i: number) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => { obj[h] = r[idx] ?? ''; });
    return { _rowNumber: 2 + i, ...obj } as Row;
  });
  return { headers, rows };
}

export async function updateCell(params: { rowNumber: number; columnKey: string; value: string }) {
  const headers = await getHeaders();
  const colIdx = headers.indexOf(params.columnKey);
  if (colIdx === -1) throw new Error('Unknown column ' + params.columnKey);
  const a1 = `${colToA1(colIdx)}${params.rowNumber}`;
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!${a1}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [[params.value]] },
  });
}

export async function appendRow(values: Record<string, string>) {
  const headers = await getHeaders();
  const rowValues = headers.map((h) => values[h] ?? '');
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TAB}!A:ZZ`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [rowValues] },
  });
  return { headers, values };
}
