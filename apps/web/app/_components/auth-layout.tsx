import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-layout site-shell">
      <aside className="auth-visual-panel" aria-label="هوية ميثاق">
        <div className="auth-visual-brand">
          <span>ميثاق للزواج</span>
          <small>لأن المودة تستحق بداية تليق بها</small>
        </div>
        <div className="auth-visual-copy">
          <p>بدايةٌ تليق بالثقة.</p>
          <h1>قرار جاد،<br />بخطوات مطمئنة.</h1>
          <span>الخصوصية والاحترام أساس كل خطوة.</span>
        </div>
        <div className="auth-visual-footer">ميثاق للزواج · مساحة عربية جادة</div>
      </aside>
      <section className="auth-workspace">{children}</section>
    </main>
  );
}
