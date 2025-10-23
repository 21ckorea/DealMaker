export const metadata = { title: "성공 물건", description: "Google Sheets editor" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{ fontFamily: 'ui-sans-serif, system-ui', margin: 0, padding: 0, background: 'linear-gradient(180deg, #fafafe 0%, #ffffff 40%)' }}>
        <div style={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
          <header style={{
            padding: '14px 16px',
            borderBottom: '1px solid rgba(0,0,0,0.06)',
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'linear-gradient(90deg, #7c3aed 0%, #06b6d4 100%)',
            color: 'white',
            boxShadow: '0 2px 10px rgba(0,0,0,0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.18)', display: 'grid', placeItems: 'center', fontSize: 16 }}>🏷️</div>
              <div>
                <div style={{ fontWeight: 800, letterSpacing: '-0.3px', fontSize: 18 }}>성공 물건</div>
                <div style={{ opacity: 0.9, fontSize: 12 }}>Google Sheets 기반 매물 관리</div>
              </div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <a href="/" style={{ color: 'white', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.35)', padding: '6px 10px', borderRadius: 8 }}>웹 보기</a>
              <a href="/m" style={{ color: 'white', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.35)', padding: '6px 10px', borderRadius: 8 }}>모바일 보기</a>
            </div>
          </header>
          <div style={{ flex: 1, minHeight: 0 }}>
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
