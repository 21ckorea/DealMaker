"use client";
import { useEffect, useRef, useState } from 'react';

type RowsResponse = { headers: string[]; rows: Array<Record<string, string> & { _rowNumber: number }> };

export default function TableClient({ initial }: { initial: RowsResponse }) {
  const [data, setData] = useState<RowsResponse | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [fit, setFit] = useState(true);
  const [scale, setScale] = useState(1);
  const [manualScale, setManualScale] = useState(1);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [showIndex, setShowIndex] = useState(false);
  const [adding, setAdding] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);

  const reload = async () => {
    setError(null);
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 15000);
      const res = await fetch('/api/rows', { cache: 'no-store', signal: controller.signal });
      clearTimeout(id);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setData(json);
    } catch (e: any) {
      if (e?.name === 'AbortError') setError('요청 시간이 초과되었습니다. 네트워크 또는 Google API 상태를 확인해주세요.');
      else setError(e.message || '알 수 없는 오류');
    }
  };

  const deleteRowReq = async (rowNumber: number) => {
    if (!rowNumber) return;
    if (!confirm(`${rowNumber}행을 삭제할까요?`)) return;
    setError(null);
    try {
      const res = await fetch('/api/rows', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rowNumber }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || '삭제 실패');
      await reload();
    } catch (e: any) {
      setError(e.message || '알 수 없는 오류');
    }
  };

  const addRow = async () => {
    if (!data) return;
    setAdding(true);
    setError(null);
    try {
      const headers = data.headers;
      const payload: Record<string, string> = {};
      headers.forEach((h) => { payload[h] = ''; });
      if (headers.includes('접수날짜')) {
        payload['접수날짜'] = new Date().toISOString().slice(0, 10);
      }
      const res = await fetch('/api/rows?skipRequired=1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || '행 추가 실패');
      await reload();
      // scroll to bottom to reveal the new row
      setTimeout(() => { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }, 50);
    } catch (e: any) {
      setError(e.message || '알 수 없는 오류');
    } finally {
      setAdding(false);
    }
  };

  const onCellBlur = async (rowNumber: number, columnKey: string, value: string) => {
    try {
      await fetch('/api/rows', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rowNumber, columnKey, value }) });
    } catch {}
  };

  useEffect(() => {
    const calc = () => {
      const wrap = wrapRef.current;
      const table = tableRef.current;
      if (!wrap || !table) return;
      // Measure natural size with scale 1
      table.style.transform = 'scale(1)';
      table.style.transformOrigin = 'top left';
      const vw = wrap.clientWidth;
      const vh = wrap.clientHeight;
      const naturalWidth = table.scrollWidth;
      const naturalHeight = table.scrollHeight;
      setNaturalSize({ w: naturalWidth, h: naturalHeight });
      if (!fit) { setScale(1); return; }
      if (naturalWidth === 0 || naturalHeight === 0) { setScale(1); return; }
      const s = Math.min(vw / naturalWidth, vh / naturalHeight, 1);
      setScale(s > 0 && isFinite(s) ? s : 1);
    };
    const ro = new ResizeObserver(calc);
    if (wrapRef.current) ro.observe(wrapRef.current);
    if (tableRef.current) ro.observe(tableRef.current);
    window.addEventListener('resize', calc);
    calc();
    return () => { window.removeEventListener('resize', calc); ro.disconnect(); };
  }, [fit, data]);

  if (!data) return <div>데이터 없음</div>;

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, padding: '6px 8px', alignItems: 'center', borderBottom: '1px solid #eee' }}>
        <button onClick={reload}>새로고침</button>
        <button onClick={addRow} disabled={adding}>{adding ? '추가중…' : '행 추가'}</button>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={fit} onChange={(e) => setFit(e.target.checked)} />
          한 화면에 맞추기
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={showIndex} onChange={(e) => setShowIndex(e.target.checked)} />
          행 번호 표시
        </label>
        <span style={{ color: '#666' }}>셀 편집 후 포커스가 나가면 자동 저장</span>
        <span style={{ marginLeft: 'auto' }} />
        {fit ? (
          <span style={{ color: '#888' }}>배율: {(scale*100).toFixed(0)}%</span>
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#666' }}>
            <button onClick={() => setManualScale((s) => Math.max(0.5, +(s - 0.1).toFixed(2)))} title="축소">-</button>
            <span style={{ minWidth: 48, textAlign: 'center' }}>{Math.round(manualScale * 100)}%</span>
            <button onClick={() => setManualScale((s) => Math.min(3, +(s + 0.1).toFixed(2)))} title="확대">+</button>
            <button onClick={() => setManualScale(1)} title="100%">리셋</button>
          </div>
        )}
        <a href="/m" style={{ marginLeft: 12, padding: '6px 10px', border: '1px solid #ddd', borderRadius: 8, textDecoration: 'none' }}>모바일 보기</a>
      </div>
      {error && <div style={{ color: 'red', padding: '6px 8px' }}>{error}</div>}
      <div ref={wrapRef} style={{ width: '100%', height: 'calc(100vh - 48px)', overflow: 'auto', position: 'relative', background: '#fff' }}>
        {/* Size box matches the visual size of the scaled table; scrollbars appear when larger than viewport */}
        <div style={{ width: (fit ? (naturalSize.w * (scale || 1)) : (naturalSize.w * manualScale)) || 'auto', height: (fit ? (naturalSize.h * (scale || 1)) : (naturalSize.h * manualScale)) || 'auto', position: 'relative' }}>
        <table ref={tableRef} style={{ position: 'absolute', top: 0, left: 0, borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 11, transform: `scale(${fit ? scale : manualScale})`, transformOrigin: 'top left' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid #ddd', padding: 2, background: '#f6f6f6', width: 40 }}>삭제</th>
              {showIndex && <th style={{ border: '1px solid #ddd', padding: 2, background: '#f6f6f6', width: 36 }}>#</th>}
              {data.headers.map((h) => (
                <th key={h} style={{ border: '1px solid #ddd', padding: 2, background: '#f6f6f6', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row._rowNumber}>
                <td style={{ border: '1px solid #eee', padding: 2, textAlign: 'center' }}>
                  <button onClick={() => deleteRowReq(row._rowNumber)} style={{ padding: '2px 6px' }}>삭제</button>
                </td>
                {showIndex && <td style={{ border: '1px solid #eee', padding: 2, background: '#fafafa', textAlign: 'right' }}>{row._rowNumber}</td>}
                {data.headers.map((h) => (
                  <td key={h} style={{ border: '1px solid #eee', padding: 2, minWidth: 80, maxWidth: 240 }}>
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => onCellBlur(row._rowNumber, h, (e.target as HTMLDivElement).innerText)}
                      style={{ outline: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >
                      {row[h] ?? ''}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
