/** The CTG logo with a white ring turning around it, and a line under it: shown while something loads (signing in). */
export default function LogoLoader({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-20" role="status" aria-live="polite" data-testid="logo-loader">
      <div className="relative w-24 h-24">
        <span
          className="absolute inset-0 rounded-full border-[3px] border-white/10 border-t-[#ffffff] animate-spin motion-reduce:animate-none"
          style={{ animationDuration: '0.9s' }}
          aria-hidden="true"
        />
        <img
          src="/assets/aistudio/chess-tactics-guide-logo-white.png"
          alt=""
          className="absolute inset-[18px] w-[60px] h-[60px] object-contain select-none motion-safe:animate-pulse"
          draggable={false}
        />
      </div>
      <p className="text-base font-semibold text-white/80">{text}</p>
    </div>
  );
}
