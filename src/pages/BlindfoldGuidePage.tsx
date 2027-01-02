import { useEffect } from 'react';
import { ArrowRight } from '../components/icons';
import LegalLayout from './legal/LegalLayout';
import { BLINDFOLD_GUIDE } from '../utils/blindfoldGuide';

/** /blindfold/guide: how to learn blindfold chess, step by step, with a link to the exercise of every step. */
export default function BlindfoldGuidePage() {
  useEffect(() => {
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'How to play blindfold chess: a step-by-step guide from knowing the squares to whole blindfold games, with exercises for every step.',
      );
  }, []);
  return (
    <LegalLayout title={BLINDFOLD_GUIDE.title} documentTitle={`${BLINDFOLD_GUIDE.title} | Chess Tactics Guide`}>
      {BLINDFOLD_GUIDE.intro.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {BLINDFOLD_GUIDE.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
          {section.bullets && (
            <ul>
              {section.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {section.link && (
            <a href={section.link.href} className="inline-flex items-center gap-1.5 self-start font-semibold">
              {section.link.label}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </section>
      ))}
    </LegalLayout>
  );
}
