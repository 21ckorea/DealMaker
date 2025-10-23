"use client";
import { useEffect, useMemo, useState } from 'react';

// Dynamic mobile create form from headers
export default function MobileCreatePage() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const required = useMemo(() => new Set(['접수날짜', '담당자']), []);

  const loadHeaders = async () => {
    setError(null);
    try {
      const res = await fetch('/api/rows', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load headers');
      setHeaders(json.headers || []);
      // Default today for 접수날짜
      if ((json.headers || []).includes('접수날짜')) {
        setValues((v) => ({ ...v, ['접수날짜']: new Date().toISOString().slice(0, 10) }));
      }
    } catch (e: any) {
      setError(e.message || '알 수 없는 오류');
    }
  };

  useEffect(() => { loadHeaders(); }, []);

  const update = (k: string, v: string) => setValues((prev) => ({ ...prev, [k]: v }));

  const submit = async () => {
    setSaving(true); setError(null); setOk(false);
    try {
      // validation
      const missing = Array.from(required).filter((k) => (values[k] ?? '').toString().trim() === '');
      if (missing.length) {
        setError(`필수 항목 누락: ${missing.join(', ')}`);
        setSaving(false);
        return;
      }
      const res = await fetch('/api/rows', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || '저장 실패');
      setOk(true);
      // redirect back to list after short delay
      setTimeout(() => { window.location.href = '/m'; }, 600);
    } catch (e: any) {
      setError(e.message || '알 수 없는 오류');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <a href="/m" style={{ textDecoration: 'none' }}>← 목록</a>
        <h3 style={{ margin: 0 }}>새 매물 등록</h3>
        <div style={{ marginLeft: 'auto' }} />
      </div>
      {error && <div style={{ color: 'red', marginBottom: 8 }}>{error}</div>}
      {ok && <div style={{ color: 'green', marginBottom: 8 }}>저장되었습니다.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 8 }}>
        {headers.map((h) => (
          <>
            <label key={h+"_label"} style={{ alignSelf: 'center', color: required.has(h) ? '#d00' : '#666' }}>
              {h}{required.has(h) ? ' *' : ''}
            </label>
            {/비고\s*1?/i.test(h) ? (
              <textarea
                key={h+"_input"}
                value={values[h] || ''}
                onChange={(e) => update(h, e.target.value)}
                rows={3}
                placeholder={`${h} 입력`}
                style={{ width: '100%', border: '1px solid #ddd', borderRadius: 8, padding: '8px 10px' }}
              />
            ) : (
              <input
                key={h+"_input"}
                value={values[h] || ''}
                onChange={(e) => update(h, e.target.value)}
                placeholder={`${h} 입력`}
                type={/날짜|date/i.test(h) ? 'date' : 'text'}
                style={{ width: '100%', border: '1px solid #ddd', borderRadius: 8, padding: '8px 10px' }}
              />
            )}
          </>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={submit} disabled={saving} style={{ padding: '10px 14px' }}>{saving ? '저장중…' : '저장'}</button>
        <a href="/m" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, textDecoration: 'none' }}>취소</a>
      </div>
    </div>
  );
}
