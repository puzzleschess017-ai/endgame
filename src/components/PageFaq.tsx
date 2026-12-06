import { FAQ } from '../utils/faq';

/** The common questions of a training page, under the trainer (see utils/faq.ts). */
export default function PageFaq({ path }: { path: string }) {
  const faq = FAQ[path];
  if (!faq) return null;
  return (
    <section
      className="mx-auto mt-10 mb-6 w-full max-w-[960px] rounded-2xl bg-[#101b2f] border border-white/10 p-5 sm:p-7"
      aria-labelledby="page-faq-heading"
      data-testid="page-faq"
    >
      <h2 id="page-faq-heading" className="text-xl font-bold text-white tracking-tight">
        {faq.heading}
      </h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {faq.items.map((item) => (
          <div key={item.q}>
            <h3 className="text-[15px] font-bold text-white">{item.q}</h3>
            <p className="mt-1 text-sm font-medium leading-relaxed text-white/70">{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
