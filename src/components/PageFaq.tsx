import { ChevronDown } from 'lucide-react';
import { FAQ } from '../utils/faq';

const BOX_CLASS = 'mx-auto mt-10 xl:mt-5 mb-6 xl:mb-0 w-full max-w-[960px] rounded-2xl bg-[#0d0d0d] border border-white/10';

/**
 * The common questions of a page (see utils/faq.ts). `collapsible`: only the heading shows, and a click on it opens
 * the list (the training pages, where the trainer comes first). The questions stay in the page either way, so search
 * engines read them.
 */
export default function PageFaq({ path, collapsible = false }: { path: string; collapsible?: boolean }) {
  const faq = FAQ[path];
  if (!faq) return null;
  const list = (
    <div className="mt-4 grid gap-5 md:grid-cols-2">
      {faq.items.map((item) => (
        <div key={item.q}>
          <h3 className="text-[15px] font-bold text-white">{item.q}</h3>
          <p className="mt-1 text-sm font-medium leading-relaxed text-white/70">{item.a}</p>
        </div>
      ))}
    </div>
  );
  if (collapsible) {
    return (
      <details className={`group ${BOX_CLASS}`} data-testid="page-faq">
        <summary className="flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden p-5 sm:px-7 rounded-2xl hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-[#39ff88]">
          <h2 className="text-xl font-bold text-white tracking-tight">{faq.heading}</h2>
          <ChevronDown className="w-5 h-5 shrink-0 text-white/70 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="px-5 pb-5 sm:px-7 sm:pb-7 -mt-4">{list}</div>
      </details>
    );
  }
  return (
    <section className={`${BOX_CLASS} p-5 sm:p-7`} aria-labelledby="page-faq-heading" data-testid="page-faq">
      <h2 id="page-faq-heading" className="text-xl font-bold text-white tracking-tight">
        {faq.heading}
      </h2>
      {list}
    </section>
  );
}
