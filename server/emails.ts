// How the emails to a player look: the thanks for signing up and the daily puzzle (server/dailyMail.ts says when they go out).
import fs from 'node:fs';
import { DATE_LOCALES, localizedPath, type SiteLang } from '../src/i18n/paths.ts';
import { solvePuzzle } from '../src/utils/dailyArchive.ts';
import { boardPng } from './boardImage.ts';
import { translator } from './i18n.ts';

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A picture inside the email, shown by its content_id. An address of the site instead would show nothing while the server sleeps. */
interface Picture {
  filename: string;
  content: string;
  content_id: string;
  content_type: 'image/png';
}

const picture = (name: string, png: Buffer): Picture => ({ filename: `${name}.png`, content: png.toString('base64'), content_id: name, content_type: 'image/png' });

export interface Email {
  subject: string;
  html: string;
  text: string;
  attachments: Picture[];
}

interface Parts {
  subject: string;
  title: string;
  lines: string[];
  board?: Buffer;
  link: string;
  button: string;
  /** One more thing to open, as a line of text under the button. */
  more?: { text: string; url: string };
  /** The small print: why it comes, and the link that turns the daily puzzle off. */
  why: string;
  off?: { text: string; url: string };
}

function compose(lang: SiteLang, { subject, title, lines, board, link, button, more, why, off }: Parts): Email {
  const href = escapeHtml(link);
  const html = `<!doctype html>
<html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(lines[0])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f3"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px"><tr><td style="padding:26px 24px">
<img src="cid:logo" width="44" height="44" alt="Chess Tactics Guide" style="display:block;border:0;border-radius:10px;margin:0 0 18px">
<h1 style="margin:0 0 8px;font-size:23px;line-height:1.3;color:#0d0d0d">${escapeHtml(title)}</h1>
${lines.map((line) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.5;color:#3a3f47">${escapeHtml(line)}</p>`).join('\n')}
${board ? `<a href="${href}" style="display:block;margin:0 0 20px"><img src="cid:board" width="432" alt="${escapeHtml(`${title}. ${lines[0]}`)}" style="display:block;width:100%;max-width:432px;height:auto;border:0;border-radius:8px;margin:0 auto"></a>\n` : ''}<p style="margin:${board ? '0' : '6px'} 0 22px;text-align:center"><a href="${href}" style="display:inline-block;background:#39ff88;color:#0d0d0d;font-size:17px;font-weight:bold;text-decoration:none;padding:15px 40px;border-radius:10px">${escapeHtml(button)}</a></p>
${more ? `<p style="margin:0 0 22px;text-align:center;font-size:16px;line-height:1.5"><a href="${escapeHtml(more.url)}" style="color:#1a6b3f;font-weight:bold">${escapeHtml(more.text)}</a></p>\n` : ''}<p style="margin:0;padding-top:16px;border-top:1px solid #e3e6ea;font-size:13px;line-height:1.6;color:#6b717b;text-align:center">${escapeHtml(why)}${off ? ` <a href="${escapeHtml(off.url)}" style="color:#1a6b3f;white-space:nowrap">${escapeHtml(off.text)}</a>` : ''}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
  const text = [title, ...lines, link, ...(more ? [`${more.text}: ${more.url}`] : []), why, ...(off ? [`${off.text}: ${off.url}`] : [])].join('\n\n');
  const logo = fs.readFileSync(new URL('../public/favicon-96.png', import.meta.url));
  return { subject, html, text, attachments: [picture('logo', logo), ...(board ? [picture('board', board)] : [])] };
}

function inLanguage(lang: SiteLang): (text: string) => string {
  const translate = translator(lang);
  return (text) => translate(text) ?? text;
}

/** What the links of an email to one player have in common. */
interface Links {
  lang: SiteLang;
  siteUrl: string;
  /** Goes behind the # of the link: tells the site that this player was here, also in a browser where nobody is signed in. */
  mark: string;
  /** Turns the daily puzzle off. */
  offUrl: string;
}

/** The puzzle of a day, to solve on the site. `mates`: so many new puzzles of Mate in 2 are open today for this player, a free account. */
export function dailyEmail({ lang, siteUrl, mark, offUrl, day, puzzle, mates }: Links & { day: string; puzzle: { fen: string; moves: string }; mates?: number }): Email {
  const t = inLanguage(lang);
  const moves = puzzle.moves.trim().split(/\s+/);
  // The position as the player sees it, after the move of the opponent.
  const { fen, side } = solvePuzzle(puzzle.fen, moves);
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString(DATE_LOCALES[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return compose(lang, {
    // The day stands in it, so that mail programs do not put the emails of a week together as one conversation.
    subject: t('Daily puzzle, {date}: mate in 2').replace('{date}', date),
    title: t('Mate in 2'),
    lines: [t(side === 'White' ? 'White to play. Can you find the mate?' : 'Black to play. Can you find the mate?')],
    board: boardPng({ fen, last: moves[0].slice(0, 4), flipped: side === 'Black' }),
    // The address of the day: today it opens the daily puzzle, later the same puzzle in the archive (server.ts).
    link: `${siteUrl}${localizedPath(lang, '/daily')}/${day}?utm_source=daily-mail&utm_medium=email#mail=${mark}`,
    button: t('Solve it'),
    ...(mates
      ? { more: { text: t(`Mate in 2: ${mates} new puzzles are waiting today`), url: `${siteUrl}${localizedPath(lang, '/mate-in-2')}?utm_source=daily-mail&utm_medium=email#mail=${mark}` } }
      : {}),
    why: t('You get the daily puzzle with your account on Chess Tactics Guide.'),
    off: { text: t('Do not send me any more'), url: offUrl },
  });
}

/** Right after an account is made. `daily`: the daily puzzle is on; `solved`: today's is solved already. */
export function welcomeEmail({ lang, siteUrl, mark, offUrl, daily, solved }: Links & { daily: boolean; solved: boolean }): Email {
  const t = inLanguage(lang);
  const title = t('Thanks for signing up!');
  return compose(lang, {
    subject: title,
    title,
    lines: [t('Your account is ready, and your results are saved on every device.'), ...(daily ? [t('From tomorrow a new puzzle comes to this address every morning.')] : [])],
    link: `${siteUrl}${localizedPath(lang, solved ? '/woodpecker' : '/daily')}?utm_source=welcome-mail&utm_medium=email#mail=${mark}`,
    button: t(solved ? 'Keep training' : "Solve today's puzzle"),
    why: t('You get this email because an account was made with this address on Chess Tactics Guide.'),
    ...(daily ? { off: { text: t('Do not send me the daily puzzle'), url: offUrl } } : {}),
  });
}
