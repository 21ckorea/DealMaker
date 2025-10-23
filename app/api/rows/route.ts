import { NextRequest, NextResponse } from 'next/server';
import { listRows, updateCell, appendRow, getHeaders, deleteRow } from '../../../lib/sheets/repo';

// Simple in-memory cache for GET /api/rows to reduce upstream traffic (dev/prod process memory)
type CacheEntry = { ts: number; data: Awaited<ReturnType<typeof listRows>> };
let CACHE: CacheEntry | null = null;
const TTL_MS = 15_000; // 15s cache window

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    let base: Awaited<ReturnType<typeof listRows>>;
    if (CACHE && Date.now() - CACHE.ts < TTL_MS) {
      base = CACHE.data;
    } else {
      base = await listRows();
      CACHE = { ts: Date.now(), data: base };
    }
    if (!q) return NextResponse.json(base, { status: 200 });
    const lower = q.toLowerCase();
    const filtered = base.rows.filter((row) => {
      return Object.entries(row).some(([k, v]) => {
        if (k === '_rowNumber') return false;
        return String(v).toLowerCase().includes(lower);
      });
    });
    return NextResponse.json({ headers: base.headers, rows: filtered }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to read sheet' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const skipRequired = searchParams.get('skipRequired') === '1';
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Body must be an object of { [header]: value }' }, { status: 400 });
    }
    // Ensure only known headers are used; ignore unknown keys
    const headers = await getHeaders();
    const normalized: Record<string, string> = {};
    headers.forEach((h) => { normalized[h] = body[h] != null ? String(body[h]) : ''; });
    // Required fields validation (can be skipped)
    if (!skipRequired) {
      const required = ['접수날짜'];
      const missing = required.filter((k) => (normalized[k] ?? '').toString().trim() === '');
      if (missing.length) {
        return NextResponse.json({ error: `필수 항목 누락: ${missing.join(', ')}` }, { status: 400 });
      }
    }
    await appendRow(normalized);
    CACHE = null; // invalidate cache
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to create row' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || typeof body.rowNumber !== 'number' || typeof body.columnKey !== 'string') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }
    await updateCell({ rowNumber: body.rowNumber, columnKey: body.columnKey, value: String(body.value ?? '') });
    CACHE = null; // invalidate cache
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to update cell' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const rowNumber = Number(body?.rowNumber);
    if (!rowNumber || Number.isNaN(rowNumber) || rowNumber < 2) {
      return NextResponse.json({ error: 'Valid rowNumber (>=2) is required' }, { status: 400 });
    }
    await deleteRow(rowNumber);
    CACHE = null; // invalidate cache
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to delete row' }, { status: 500 });
  }
}
