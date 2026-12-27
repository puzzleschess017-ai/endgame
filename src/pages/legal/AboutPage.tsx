// What the site is, what is on it (from the menu, so nothing is forgotten when a training is added) and whose work it uses.
import { useEffect, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { MenuIcon, SITE_PARTS, type SitePart } from '../../components/menuItems';
import { CARD_CLASS } from '../../components/panelUi';
import { ABOUT_PARAGRAPHS } from '../../utils/aboutText';
import { pieceCredits } from '../../utils/appearance';
import { setPageTitle } from '../../utils/pageTitle';

const LINK = 'inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2';

/** The whole card opens the part; the pages on its cards have links of their own. */
function Part({ part }: { part: SitePart }) {
  return (
    <li className="relative rounded-2xl bg-[#171717] border border-white/10 hover:border-[#39ff88] p-4 sm:p-5 flex items-start gap-4" data-testid={`about-${part.id}`}>
      <MenuIcon id={part.id} size={42} />
      <div className="min-w-0 flex flex-col gap-1.5">
        <h3 className="text-lg font-bold leading-tight">
          <a href={part.href} className="text-white no-underline after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[#39ff88]">
            {part.label}
          </a>
        </h3>
        <p className="text-sm font-medium leading-snug text-white/65">{part.text}</p>
        {part.items.length > 0 && (
          <ul className="flex flex-wrap gap-x-4">
            {part.items.map((item) => (
              <li key={item.id}>
                <a href={item.href} className="relative inline-block py-1 text-[13px] font-semibold text-[#39ff88] no-underline hover:underline underline-offset-2">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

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
      <div className="mx-auto w-full max-w-[960px] flex flex-col gap-7 sm:gap-8 text-[15px] font-medium leading-relaxed text-white/80">
        <header className="flex flex-col gap-3 max-w-[75ch]">
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-white [overflow-wrap:anywhere]">About Chess Tactics Guide</h1>
          <p>{ABOUT_PARAGRAPHS.start}</p>
          <p>{ABOUT_PARAGRAPHS.today}</p>
        </header>

        <section className="flex flex-col gap-3 sm:gap-4">
          <h2 className="text-xl font-bold text-white tracking-tight">What you can do here</h2>
          <ul className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {SITE_PARTS.map((part) => (
              <Part key={part.id} part={part} />
            ))}
          </ul>
        </section>

        <div className={`${CARD_CLASS} sm:!p-7 md:!grid md:grid-cols-2 !gap-x-10 !gap-y-8`}>
          <Section id="woodpecker-method" title="What is the Woodpecker method?">
            <p>
              The Woodpecker method trains chess by repetition. It was developed by the Swedish chess player Hans Tikkanen
              and described by him and Axel Smith in their book <em translate="no">The Woodpecker Method</em> (2018). The name comes from
              the bird that keeps hitting the same spot.
            </p>
            <p>
              Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the
              book, which explains the method in far more depth.
            </p>
            <a href="/guides/woodpecker-method" className={LINK}>
              The Woodpecker Method: A Step-by-Step Guide <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </Section>

          <Section title="Where the puzzles come from">
            <p>{ABOUT_PARAGRAPHS.puzzles}</p>
            <p>{ABOUT_PARAGRAPHS.mates}</p>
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

          {/* The licences ask for these names and links. The one to the source of the engine must stay (GPL, see README). */}
          <Section title="Credits">
            <p>
              The engine is Stockfish, free software under the GPL. <a href="https://github.com/nmrugg/stockfish.js" className="text-[#39ff88] underline underline-offset-2">Source code</a>
            </p>
            <p>
              Icons by Lorc, Delapouite and others from <a href="https://game-icons.net" className="text-[#39ff88] underline underline-offset-2">game-icons.net</a>,{' '}
              <a href="https://creativecommons.org/licenses/by/3.0/" className="text-[#39ff88] underline underline-offset-2">CC BY 3.0</a>.
            </p>
            <p>
              Chess pieces: <span translate="no">{pieceCredits()}</span>. <a href="/pieces/licences.txt" className="text-[#39ff88] underline underline-offset-2">Licences</a>
            </p>
          </Section>
        </div>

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
