// What a training page is (src/utils/pageText.ts), under the trainer for a visitor without an account: it says what
// the mode is and how it works, and it is the text search engines read after the page has run. Someone signed in
// already knows, so it is left out for them.
import { ArrowRight } from 'lucide-react';
import type { PageText } from '../utils/pageText';
import { appPathname } from '../i18n/paths';

// Phones and tablets only: on a big screen the panel beside the board already says how the mode works, and the common questions
// are under it. (Search engines read the page as a phone does, and the server writes this text into it too.)

const BOX_CLASS = 'lg:hidden mx-auto mt-10 xl:mt-5 w-full max-w-[960px] rounded-2xl bg-[#0d0d0d] border border-white/10 p-5 sm:p-7';

export default function PageAbout({ text }: { text: PageText }) {
  // The trainer is right above, so a link to the page itself ("Start the coordinates trainer") is left out.
  const start = text.start && text.start.href !== appPathname() ? text.start : undefined;
  return (
    <section className={BOX_CLASS} aria-labelledby="page-about-heading" data-testid="page-about">
      <h2 id="page-about-heading" className="text-xl font-bold text-white tracking-tight">
        {text.h1}
      </h2>
      <div className="mt-3 flex flex-col gap-3 max-w-[75ch]">
        {text.paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-[15px] font-medium leading-relaxed text-white/75">
            {paragraph}
          </p>
        ))}
      </div>
      {text.sections && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {text.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="text-base font-bold text-white">{section.heading}</h3>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-sm font-medium leading-relaxed text-white/70">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-2 flex flex-col gap-1.5 list-disc pl-5 marker:text-[#39ff88]">
                  {section.bullets.map((item) => (
                    <li key={item} className="text-sm font-medium leading-relaxed text-white/70">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
      {start && (
        <a
          href={start.href}
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2"
        >
          {start.label} <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
