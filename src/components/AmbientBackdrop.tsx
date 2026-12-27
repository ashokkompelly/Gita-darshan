export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Soft top-left directional key light to ground sculpted neumorphic shadows */}
      <div
        className="dark:hidden absolute inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(circle at 12% 8%, rgba(255,255,255,0.65) 0%, transparent 48%), radial-gradient(circle at 88% 92%, rgba(160,178,204,0.22) 0%, transparent 52%)',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 14% 8%, rgba(223,177,91,0.06) 0%, transparent 44%), radial-gradient(circle at 85% 90%, rgba(10,14,22,0.5) 0%, transparent 55%)',
        }}
      />

      {/* Quiet concentric carved-style arc */}
      <svg
        viewBox="0 0 800 800"
        fill="none"
        className="animate-orbit-slow absolute top-[-220px] right-[-220px] w-[720px] h-[720px] opacity-[0.045] dark:opacity-[0.06] text-[#1A4B78] dark:text-[#DFB15B]"
      >
        <circle cx="400" cy="400" r="240" stroke="currentColor" strokeWidth="0.9" />
        <circle cx="400" cy="400" r="320" stroke="currentColor" strokeWidth="0.6" strokeDasharray="5 12" />
      </svg>
    </div>
  );
}
