// What the site is, what is on it (from the menu, so nothing is forgotten when a training is added) and whose work it uses.
import { useEffect, type ReactNode } from 'react';
import { ArrowRight, ChevronDown } from '../../components/icons';
import AppShell from '../../components/AppShell';
import { MenuIcon, SITE_PARTS, type SitePart } from '../../components/menuItems';
import { ABOUT_PARAGRAPHS } from '../../utils/aboutText';
import { MATE2_COUNT } from '../../matein2/progress';
import { ENDGAMES_COUNT } from '../../utils/pricing';
import { pieceCredits } from '../../utils/appearance';
import { setPageTitle } from '../../utils/pageTitle';

const LINK = 'inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2';

/** A part of the site in one line; the whole line opens it. */
function Part({ part }: { part: SitePart }) {
  return (
    <li data-testid={`about-${part.id}`}>
      <a href={part.href} className="group h-full flex items-center gap-3.5 rounded-xl px-2.5 py-2.5 -mx-2.5 no-underline hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-[#39ff88]">
        <MenuIcon id={part.id} size={42} />
        <span className="min-w-0 flex flex-col">
          <span className="text-base font-bold leading-snug text-white group-hover:text-[#39ff88]">{part.label}</span>
          <span className="text-sm font-medium leading-snug text-white/65">{part.text}</span>
        </span>
      </a>
    </li>
  );
}

/** The site in numbers. */
const NUMBERS: Array<{ value: string; label: string }> = [
  { value: '120,000+', label: 'puzzles to solve' },
  { value: String(MATE2_COUNT), label: 'hard mates in 2' },
  { value: String(ENDGAMES_COUNT), label: 'endgames against Stockfish' },
  { value: '12', label: 'languages' },
];

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="flex flex-col items-start gap-2.5">
      <h2 className="text-lg font-bold text-white">{title}</h2>
      {children}
    </section>
  );
}

export default function AboutPage() {
  useEffect(() => setPageTitle('About | Chess Tactics Guide'), []);
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[960px] flex flex-col gap-9 sm:gap-12 text-[15px] font-medium leading-relaxed text-white/80">
        <header className="flex flex-col gap-3 sm:gap-4">
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-white [overflow-wrap:anywhere]">About Chess Tactics Guide</h1>
          <p className="max-w-[62ch] text-base sm:text-lg leading-relaxed">{ABOUT_PARAGRAPHS.start}</p>
        </header>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 border-y border-white/12 py-5 sm:py-6" data-testid="about-numbers">
          {NUMBERS.map(({ value, label }) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm font-medium leading-snug text-white/65">{label}</dt>
              <dd className="text-2xl sm:text-3xl font-bold leading-tight text-white tabular-nums" translate="no">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <section className="flex flex-col gap-2 sm:gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">What you can do here</h2>
          <ul className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
            {SITE_PARTS.map((part) => (
              <Part key={part.id} part={part} />
            ))}
          </ul>
        </section>

        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <Section id="woodpecker-method" title="What is the Woodpecker method?">
            <p>
              The Woodpecker method trains chess by repetition. It was developed by the Swedish chess player Hans Tikkanen
              and described by him and Axel Smith in their book <em translate="no">The Woodpecker Method</em> (2018). The name comes from
              the bird that keeps hitting the same spot.
            </p>
            <a href="/guides/woodpecker-method" className={LINK}>
              The Woodpecker Method: A Step-by-Step Guide <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </Section>

          <Section title="Where the puzzles come from">
            <p>{ABOUT_PARAGRAPHS.puzzles}</p>
            <a href="https://database.lichess.org/#puzzles" className={LINK}>
              The Lichess puzzle database <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </Section>

          <Section title="Free and Premium">
            <p>{ABOUT_PARAGRAPHS.plans}</p>
            <a href="/pricing" className={LINK}>
              Compare the plans <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </Section>
        </div>

        {/* The licences ask for these names and links. The one to the source of the engine must stay (GPL, see README). */}
        <details className="group border-y border-white/12 text-sm text-white/70" data-testid="about-credits">
          <summary className="flex items-center justify-between gap-3 py-3.5 text-[15px] font-bold text-white cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-[#39ff88]">
            Credits <ChevronDown className="w-4 h-4 shrink-0 text-white/60 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="flex flex-col gap-2.5 pb-4 max-w-[80ch]">
            <p>
              Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the
              book, which explains the method in far more depth.
            </p>
            <p>
              The engine is Stockfish, free software under the GPL. <a href="https://github.com/nmrugg/stockfish.js" className="text-[#39ff88] underline underline-offset-2">Source code</a>
            </p>
            <p>
              Icons:{' '}
              <span translate="no">
                <a href="https://phosphoricons.com" className="text-[#39ff88] underline underline-offset-2">Phosphor Icons</a> (MIT),{' '}
                <a href="https://fontawesome.com" className="text-[#39ff88] underline underline-offset-2">Font Awesome Free</a> (<a href="https://creativecommons.org/licenses/by/4.0/" className="text-[#39ff88] underline underline-offset-2">CC BY 4.0</a>),{' '}
                Lorc, Delapouite, <a href="https://game-icons.net" className="text-[#39ff88] underline underline-offset-2">game-icons.net</a> (<a href="https://creativecommons.org/licenses/by/3.0/" className="text-[#39ff88] underline underline-offset-2">CC BY 3.0</a>)
              </span>
            </p>
            <p>
              Chess pieces: <span translate="no">{pieceCredits()}</span>. <a href="/pieces/licences.txt" className="text-[#39ff88] underline underline-offset-2">Licences</a>
            </p>
          </div>
        </details>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Questions, ideas or a bug to report?</span>
          <a href="/contact" className={LINK}>
            Write to us <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </p>
      </div>
    </AppShell>
  );
}
