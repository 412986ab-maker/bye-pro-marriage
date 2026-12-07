import Link from "next/link";

type MithaqBrandProps = { className?: string };

export function MithaqBrand({ className = "auth-brand" }: MithaqBrandProps) {
  return (
    <Link
      className={`welcome-brand ${className}`}
      href="/"
      aria-label="ميثاق للزواج — الصفحة الرئيسية"
    >
      <span className="welcome-brand-ar">ميثاق</span>
      <span className="welcome-brand-en">MITHAQ MARRIAGE</span>
    </Link>
  );
}
