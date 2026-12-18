/* eslint-disable @next/next/no-img-element -- small static SVG, no optimisation needed */
export function Brand({ tagline }: { tagline?: string }) {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.svg" alt="" width={48} height={48} />
      <div>
        <div className="text-2xl font-bold text-plum-dark">মাতৃকণ্ঠ</div>
        {tagline && <div className="text-sm text-muted">{tagline}</div>}
      </div>
    </div>
  );
}
