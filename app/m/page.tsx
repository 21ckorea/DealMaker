"use client";
import { useEffect, useMemo, useState } from 'react';

type RowsResponse = { headers: string[]; rows: Array<Record<string, string> & { _rowNumber: number }> };

export default function MobileListPage() {
  const [q, setQ] = useState('');
  const [data, setData] = useState<RowsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);

  const fetchData = async (keyword: string) => {
    setLoading(true); setError(null);
    try {
      const url = keyword ? `/api/rows?q=${encodeURIComponent(keyword)}` : '/api/rows';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setData(json);
    } catch (e: any) {
      setError(e.message || '알 수 없는 오류');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(''); }, []);

  const cards = useMemo(() => {
    if (!data) return [] as Array<{ row: Record<string, string> & { _rowNumber: number } }>; 
    return data.rows.map(row => ({ row }));
  }, [data]);

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '12px 12px 80px' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 10, paddingBottom: 8 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="키워드로 전체 컬럼 검색"
          style={{ flex: 1, border: '1px solid #ddd', borderRadius: 8, padding: '10px 12px' }}
        />
        <button onClick={() => fetchData(q)} style={{ padding: '10px 14px' }}>검색</button>
        <a href="/m/new" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, textDecoration: 'none' }}>새 등록</a>
        <a href="/" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, textDecoration: 'none' }}>웹 보기</a>
      </div>
      {loading && <div style={{ padding: 12 }}>불러오는 중…</div>}
      {error && <div style={{ padding: 12, color: 'red' }}>에러: {error}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
        {cards.map((c, i) => (
          <div key={i} style={{ border: '1px solid #eee', borderRadius: 12, padding: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '72px 1fr 72px 1fr', rowGap: 4, columnGap: 4 }}>
              {(data?.headers || []).map((h) => {
                const isNote = /^(비고1?|備考1?)$/i.test(h.trim()) || /비고\s*1?/i.test(h);
                const labelEl = (
                  <div
                    key={h+"_label"}
                    style={{ color: '#777', fontSize: 12, lineHeight: '18px', whiteSpace: 'nowrap', textAlign: 'right', ...(isNote ? { gridColumn: '1 / span 1' } : {}) }}
                  >
                    {h}
                  </div>
                );
                const valueEl = (
                  <div
                    key={h+"_value"}
                    title={(c.row[h] || '-') as string}
                    style={{ fontSize: 14, lineHeight: '18px', 
                      ...(isNote 
                        ? { whiteSpace: 'pre-wrap', wordBreak: 'break-word', gridColumn: '2 / span 3' }
                        : { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }
                      )
                    }}
                    onClick={!isNote ? () => setViewer((c.row[h] || '-') as string) : undefined}
                  >
                    {c.row[h] || '-'}
                  </div>
                );
                if (isNote) {
                  // Return label+value and an explicit breaker to guarantee new row afterwards
                  const breaker = <div key={h+"_break"} style={{ gridColumn: '1 / span 4', height: 0 }} />;
                  return [labelEl, valueEl, breaker];
                }
                return [labelEl, valueEl];
              })}
            </div>
          </div>
        ))}
        {(!loading && data && data.rows.length === 0) && <div style={{ padding: 12, color: '#666' }}>검색 결과가 없습니다.</div>}
      </div>
      {viewer && (
        <div
          onClick={() => setViewer(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 720, width: '100%', background: '#fff', borderRadius: 12, padding: 14, boxShadow: '0 6px 20px rgba(0,0,0,0.2)' }}
          >
            <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 15, lineHeight: '22px' }}>{viewer}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
              <button onClick={() => { navigator.clipboard?.writeText(viewer); }} style={{ padding: '8px 12px' }}>복사</button>
              <button onClick={() => setViewer(null)} style={{ padding: '8px 12px' }}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
