import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { parseBlindfoldParams, pickBlindfoldPuzzles } from './server/blindfold.ts';
import { dayHash, dayKey, pickDailyPuzzle, secondsUntilNextDay } from './server/daily.ts';
import { challengePreview, decodeChallenge, encodeChallenge } from './src/utils/challenge.ts';
import { parseLadderParams, pickLadderPuzzles } from './server/ladder.ts';
import {
  actionFor,
  cancelUserSubscription,
  createCheckout,
  createPaymentStore,
  loadPaymentSettings,
  NO_SUBSCRIPTION,
  createPremiumGuard,
  subscriptionOf,
  subscriptionView,
  trialDaysFor,
  verifyWebhook,
} from './server/payments.ts';
import { createGifts } from './server/gifts.ts';
import { createTablebase } from './server/tablebase.ts';
import { createTierLookup } from './server/tier.ts';
import { DEFAULT_SUPABASE_KEY, DEFAULT_SUPABASE_URL } from './src/auth/project.ts';
import { ALL_GAMES_COUNTS, checkBlindfoldLevel, checkBlindfoldMateIn, checkGamesCount, checkWoodpecker } from './src/utils/access.ts';
import { PREMIUM_TRIAL_DAYS } from './src/utils/premium.ts';
import type { BlindfoldLevel, MateIn } from './src/utils/blindfold.ts';
import { GUEST_BLINDFOLD_ROUND } from './src/utils/guestTrial.ts';
import type { PuzzleCountOption } from './src/types.ts';
import { contentFor, type ArchivePuzzle, type DailyToday } from './server/prerender.ts';
import { INDEXNOW_KEY, allUrls, dailyUrls, isPublicSite, submitIndexNow } from './server/indexnow.ts';
import { sideToPlay } from './src/utils/daily.ts';
import { archiveDayOf, isArchiveDay, solvePuzzle } from './src/utils/dailyArchive.ts';
import { preloadTags, readManifest } from './server/preload.ts';
import {
  FLOW_COOKIE,
  authorizeUrl,
  clearFlowCookieHeader,
  finishLichessLogin,
  flowCookieHeader,
  loadLichessSettings,
  newPkce,
  openFlow,
  readCookie,
  safeFrom,
  safeNext,
  sealFlow,
} from './server/lichess.ts';
import { cleanSiteUrl, isLocalized, pageFor, renderPage, robotsTxt, sitemapXml } from './server/seo.ts';
import { translateHtml, translator } from './server/i18n.ts';
import { cleanEmail, createResetLimiter, loadResetSettings, RESET_FAILED, sendPasswordReset } from './server/passwordReset.ts';
import { createDailyMails, MOST_A_DAY } from './server/dailyMail.ts';
import { isLocalizedLang, splitLangPath, type SiteLang } from './src/i18n/paths.ts';
import {
  RATING_BANDS,
  parseSampleQuery,
  parseSetIds,
  splitMixedCount,
  type RatingBand,
  type SampleDifficulty,
  type SampleMode,
  DIFFICULTY_RATING_RANGES,
} from './server/woodpecker.ts';
import { motifPattern, type Motif } from './src/utils/motifs.ts';
import { fetchOwnGames, parseOwnGamesQuery } from './server/ownGames.ts';
import { fetchLinkedGame, parseGameLinkQuery } from './server/gameLink.ts';

const PORT = Number(process.env.PORT) || 3000;
const FONTS_DIR = path.resolve(process.cwd(), 'public', 'fonts');

const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'expert']);
const DIFFICULTY_TO_CODE: Record<string, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

interface RawPuzzleRow {
  puzzle_id: string;
  fen: string;
  moves: string;
  rating: number;
  rating_deviation?: number;
  popularity?: number;
  themes: string;
  num_moves?: number;
}

interface RangeMeta {
  minId: number;
  maxId: number;
  count: number;
}

let db: Database.Database | null = null;
let resolvedDbPath: string | null = null;
let cachedMeta: {
  totalPuzzles: number;
  dbSizeBytes: number;
  ranges: Record<string, RangeMeta>;
  byDifficulty: Record<string, number>;
  byTheme: Record<string, number>;
} | null = null;

function findDatabasePath(): string {
  const candidates = [
    process.env.DB_PATH,
    process.env.PUZZLE_DB_PATH,
    path.resolve(process.cwd(), 'endgame.db'),
    path.resolve(process.cwd(), 'puzzles.db'),
    path.resolve(process.cwd(), 'data', 'puzzles.db'),
    path.resolve(process.cwd(), '..', 'chess-training (6)', 'data', 'puzzles.db'),
    path.resolve(process.cwd(), '..', 'chess-training', 'data', 'puzzles.db'),
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        const stat = fs.statSync(candidate);
        if (stat.size > 1024 * 1024) {
          return candidate;
        }
      } catch {
        // ignore
      }
    }
  }

  return path.resolve(process.cwd(), 'endgame.db');
}

function hasTable(database: Database.Database, tableName: string): boolean {
  try {
    const row = database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(tableName);
    return Boolean(row);
  } catch {
    return false;
  }
}

function hasColumn(database: Database.Database, tableName: string, columnName: string): boolean {
  try {
    const cols = database.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
    return cols.some((c) => c.name === columnName);
  } catch {
    return false;
  }
}

function hasIndex(database: Database.Database, indexName: string): boolean {
  try {
    const row = database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get(indexName);
    return Boolean(row);
  } catch {
    return false;
  }
}

function getDb(): Database.Database {
  if (!db) {
    resolvedDbPath = findDatabasePath();
    if (!fs.existsSync(resolvedDbPath)) {
      throw new Error(`Database file not found on disk: ${resolvedDbPath}`);
    }
    const stat = fs.statSync(resolvedDbPath);
    if (stat.size === 0) {
      throw new Error(`Database file is empty (0 bytes): ${resolvedDbPath}`);
    }
    console.log(`[Database] Connecting to SQLite database: ${resolvedDbPath} (${(stat.size / (1024 * 1024 * 1024)).toFixed(2)} GB)`);
    db = new Database(resolvedDbPath, { readonly: true, fileMustExist: true });
    try {
      db.pragma('journal_mode = WAL');
    } catch {
      // WAL pragma might be read-only if permissions forbid journal creation
    }
  }
  return db;
}

function getMeta() {
  if (cachedMeta) return cachedMeta;
  const database = getDb();
  const actualSize = resolvedDbPath && fs.existsSync(resolvedDbPath) ? fs.statSync(resolvedDbPath).size : 0;

  let totalPuzzles = 0;
  let ranges: Record<string, RangeMeta> = {};
  const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0, expert: 0 };
  let byTheme: Record<string, number> = {};

  // Safely check if db_meta table exists without assuming it does
  if (hasTable(database, 'db_meta')) {
    try {
      const rows = database.prepare('SELECT key, value FROM db_meta').all() as Array<{ key: string; value: string }>;
      const map = new Map<string, string>();
      for (const row of rows) {
        map.set(row.key, row.value);
      }

      if (map.has('dataset_stats_v1')) {
        try {
          const stats = JSON.parse(map.get('dataset_stats_v1')!);
          totalPuzzles = Number(stats.totalPuzzles ?? 0);
          if (stats.themeCounts) {
            byTheme = stats.themeCounts;
          }
        } catch {
          // ignore
        }
      }

      if (map.has('total_puzzles')) {
        totalPuzzles = Number(map.get('total_puzzles') ?? 0);
      }
      if (map.has('ranges')) {
        try {
          ranges = JSON.parse(map.get('ranges')!);
        } catch {}
      }
      if (map.has('theme_counts')) {
        try {
          byTheme = JSON.parse(map.get('theme_counts')!);
        } catch {}
      }
    } catch (err) {
      console.warn('[Database] Failed to read db_meta, falling back safely:', err);
    }
  }

  // If totalPuzzles not in metadata, query from puzzles table if available
  if (!totalPuzzles && hasTable(database, 'puzzles')) {
    try {
      const row = database.prepare('SELECT COUNT(*) as count FROM puzzles').get() as { count: number } | undefined;
      totalPuzzles = row?.count ?? 0;
    } catch {
      totalPuzzles = 0;
    }
  }

  // Counted here, not read from db_meta: the bands (server/woodpecker.ts) can change without a new database.
  if (hasColumn(database, 'puzzles', 'rating')) {
    const count = database.prepare('SELECT COUNT(*) as count FROM puzzles WHERE rating >= ? AND rating < ?');
    for (const [band, { minRating, maxRating }] of Object.entries(DIFFICULTY_RATING_RANGES)) {
      byDifficulty[band] = (count.get(minRating, maxRating) as { count: number }).count;
    }
  }

  cachedMeta = {
    totalPuzzles,
    dbSizeBytes: actualSize,
    ranges,
    byDifficulty,
    byTheme,
  };
  return cachedMeta;
}

// Extra SQL condition that limits puzzles to real endgames (empty for the classic set, which uses
// every puzzle).
// - New databases carry an `is_endgame` flag precomputed with the material rule
//   from scripts/build-endgame-db.mjs.
// - Older databases fall back to the (very loose) Lichess "endgame" theme tag.
function endgameCondition(
  database: Database.Database,
  hasThemes: boolean,
  mode: SampleMode = 'endgame',
): string {
  if (mode === 'classic') return '';
  if (hasColumn(database, 'puzzles', 'is_endgame')) {
    return 'AND is_endgame = 1';
  }
  return hasThemes ? "AND themes LIKE '%endgame%'" : '';
}

function formatPuzzle(row: RawPuzzleRow) {
  const moveList = row.moves.trim().split(/\s+/);
  const numMoves =
    typeof row.num_moves === 'number' && Number.isFinite(row.num_moves)
      ? row.num_moves
      : Math.max(1, Math.ceil((moveList.length - 1) / 2));

  return {
    puzzleId: row.puzzle_id,
    fen: row.fen,
    moves: moveList,
    rating: row.rating,
    ratingDeviation: row.rating_deviation ?? 75,
    popularity: row.popularity ?? 90,
    themes: row.themes.trim().split(/\s+/),
    numMoves,
  };
}

// Random puzzles for a difficulty. "mixed" takes an even share from every rating band, shuffled together.
// `mode` picks the pool: real endgames only, or every puzzle (classic).
function samplePuzzlesFromDb(
  database: Database.Database,
  difficulty: SampleDifficulty,
  count: number,
  meta: ReturnType<typeof getMeta>,
  mode: SampleMode,
  motif: Motif | null = null,
) {
  if (difficulty !== 'mixed') return samplePuzzlesOfBand(database, difficulty, count, meta, mode, motif);

  const shares = splitMixedCount(count);
  const rows: ReturnType<typeof samplePuzzlesOfBand> = [];
  for (const band of RATING_BANDS) {
    if (shares[band] > 0) rows.push(...samplePuzzlesOfBand(database, band, shares[band], meta, mode, motif));
  }
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rows[i];
    rows[i] = rows[j];
    rows[j] = tmp;
  }
  return rows;
}

function samplePuzzlesOfBand(
  database: Database.Database,
  difficulty: RatingBand,
  count: number,
  meta: ReturnType<typeof getMeta>,
  mode: SampleMode,
  motif: Motif | null = null,
) {
  const hasIdCol = hasColumn(database, 'puzzles', 'id');
  const hasDiffCol = hasColumn(database, 'puzzles', 'difficulty');
  const hasRandKey = hasColumn(database, 'puzzles', 'rand_key');
  const hasThemes = hasColumn(database, 'puzzles', 'themes');

  // One motif: only puzzles whose themes name it (a whole word of the space-separated list). The value is checked
  // against the list in src/utils/motifs.ts and bound as a parameter.
  const motifCondition = motif && hasThemes ? "AND (' ' || themes || ' ') LIKE ?" : '';
  const motifArgs = motif && hasThemes ? [motifPattern(motif)] : [];

  const range = meta.ranges?.[difficulty];
  if (!motif && hasIdCol && hasDiffCol && range && range.count >= count) {
    const span = range.maxId - range.minId + 1;
    const chosenIds = new Set<number>();
    while (chosenIds.size < count) {
      const randId = range.minId + Math.floor(Math.random() * span);
      chosenIds.add(randId);
    }
    const ids = Array.from(chosenIds);
    const placeholders = ids.map(() => '?').join(',');
    const rows = database
      .prepare(`
        SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes, num_moves
        FROM puzzles
        WHERE id IN (${placeholders})
      `)
      .all(...ids) as RawPuzzleRow[];

    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = rows[i];
      rows[i] = rows[j];
      rows[j] = tmp;
    }
    return rows.map(formatPuzzle);
  }

  // Actual Lichess database structure
  const ratingRange = DIFFICULTY_RATING_RANGES[difficulty] ?? DIFFICULTY_RATING_RANGES.medium;
  const themeCondition = endgameCondition(database, hasThemes, mode);

  if (hasRandKey) {
    const MAX_RAND_KEY = 2147483647;
    const pivot = 1 + Math.floor(Math.random() * (MAX_RAND_KEY - 1));
    const hasRandIdx = hasIndex(database, 'idx_puzzles_rand_rating');
    const indexHint = hasRandIdx ? 'INDEXED BY idx_puzzles_rand_rating' : '';

    const sqlForward = `
      SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
      FROM puzzles ${indexHint}
      WHERE rand_key >= ? AND rating >= ? AND rating < ? ${themeCondition} ${motifCondition}
      ORDER BY rand_key ASC
      LIMIT ?
    `;

    let rows = database
      .prepare(sqlForward)
      .all(pivot, ratingRange.minRating, ratingRange.maxRating, ...motifArgs, count) as RawPuzzleRow[];

    if (rows.length < count) {
      const sqlWrap = `
        SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
        FROM puzzles ${indexHint}
        WHERE rand_key < ? AND rating >= ? AND rating < ? ${themeCondition} ${motifCondition}
        ORDER BY rand_key ASC
        LIMIT ?
      `;
      const wrapRows = database
        .prepare(sqlWrap)
        .all(pivot, ratingRange.minRating, ratingRange.maxRating, ...motifArgs, count - rows.length) as RawPuzzleRow[];
      rows = rows.concat(wrapRows);
    }

    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = rows[i];
      rows[i] = rows[j];
      rows[j] = tmp;
    }

    return rows.map(formatPuzzle);
  }

  // Fallback
  const rows = database
    .prepare(`
      SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
      FROM puzzles
      WHERE rating >= ? AND rating < ? ${themeCondition} ${motifCondition}
      LIMIT ?
    `)
    .all(ratingRange.minRating, ratingRange.maxRating, ...motifArgs, count) as RawPuzzleRow[];

  return rows.map(formatPuzzle);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Security headers for every response. The page is never shown inside another site's frame, browsers must
  // not guess file types, and other sites get only our address, not the full path, when a link is followed.
  // COOP allows popups, so signing in or paying in a new window keeps working.
  app.use((_req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  const siteUrl = cleanSiteUrl(process.env.SITE_URL);

  // Payments (Dodo Payments, see server/payments.ts). Off until the environment variables are set.
  const supabaseUrl = process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
  const payments = loadPaymentSettings(process.env, supabaseUrl);
  const paymentStore = payments.webhook ? createPaymentStore({ url: supabaseUrl, serviceKey: payments.webhook.serviceKey }) : null;

  // Dodo tells the site about a payment here. This route comes before express.json(): the signature is over the
  // exact bytes that were sent, so the body must stay raw. A wrong signature is a 400; a failure to save is a 500, so
  // that Dodo sends the event again; everything else is acknowledged with 200.
  app.post('/api/webhooks/dodo', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    if (!payments.webhook || !paymentStore) {
      res.status(503).json({ error: 'Payments are not set up on this server.' });
      return;
    }
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const header = (name: string) => req.header(name) ?? undefined;
    if (!verifyWebhook(payments.webhook.secret, { id: header('webhook-id'), timestamp: header('webhook-timestamp'), signature: header('webhook-signature') }, body)) {
      res.status(400).json({ error: 'Bad signature.' });
      return;
    }
    let event: unknown;
    try {
      event = JSON.parse(body.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'The body is not JSON.' });
      return;
    }
    const action = actionFor(event, payments.webhook.premiumProducts);
    if (action) {
      try {
        await paymentStore.apply(action);
        // The server remembers a plan for a minute: forget it, so the person sees the new plan at once.
        tierOf.forget(action.userId);
        console.log(`[payments] ${(event as { type?: string }).type} -> ${action.kind}`);
      } catch (err) {
        console.error('[payments] could not save', err instanceof Error ? err.message : err);
        res.status(500).json({ error: 'Could not save the payment.' });
        return;
      }
    } else if (typeof (event as { type?: unknown } | null)?.type === 'string' && /^(subscription|payment|refund)\./.test((event as { type: string }).type)) {
      // Not an error, but worth a line: a payment event that changed nothing (for example one without a user id).
      console.log(`[payments] ${(event as { type: string }).type} ignored`);
    }
    res.status(200).json({ ok: true });
  });

  // "Continue with Lichess" (see server/lichess.ts). Off until SUPABASE_SERVICE_ROLE_KEY is set; the login page then says so.
  const lichess = loadLichessSettings(process.env, siteUrl, supabaseUrl);
  const secureCookies = siteUrl.startsWith('https://');
  // `next`: where the person was going, so another way of signing in still leads there.
  const lichessFail = (res: express.Response, reason: string, next = '/') => {
    res.set('Cache-Control', 'no-store');
    res.append('Set-Cookie', clearFlowCookieHeader(secureCookies));
    res.redirect(302, `/login?lichess=${encodeURIComponent(reason)}${next === '/' ? '' : `&next=${encodeURIComponent(next)}`}`);
  };
  // An older page in another language may still link to /sr/auth/lichess: the sign-in itself has no language.
  app.get(/^\/[a-z]{2}\/auth\/lichess(\/callback)?$/, (req, res) => {
    const rest = req.originalUrl.replace(/^\/[a-z]{2}(?=\/auth\/lichess)/, '');
    res.set('Cache-Control', 'no-store');
    res.redirect(302, rest);
  });
  app.get('/auth/lichess', (req, res) => {
    if (!lichess) return lichessFail(res, 'unavailable', safeNext(req.query.next));
    // The cookie of the flow belongs to one host: start on the host of the site, the one Lichess sends the person back to.
    const wanted = new URL(siteUrl).host;
    if (req.headers.host && req.headers.host !== wanted) {
      const query = new URLSearchParams({ next: safeNext(req.query.next), from: safeFrom(req.query.from) }).toString();
      res.redirect(302, `${siteUrl}/auth/lichess?${query}`);
      return;
    }
    const pkce = newPkce();
    res.set('Cache-Control', 'no-store');
    res.append('Set-Cookie', flowCookieHeader(sealFlow(lichess.cookieKey, { verifier: pkce.verifier, state: pkce.state, next: safeNext(req.query.next), from: safeFrom(req.query.from) }), secureCookies));
    res.redirect(302, authorizeUrl(lichess, pkce));
  });
  app.get('/auth/lichess/callback', async (req, res) => {
    if (!lichess) return lichessFail(res, 'unavailable');
    const flow = openFlow(lichess.cookieKey, readCookie(req.headers.cookie, FLOW_COOKIE));
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (typeof req.query.error === 'string') return lichessFail(res, 'denied', flow?.next);
    if (!flow || !code || req.query.state !== flow.state) return lichessFail(res, 'unavailable', flow?.next);
    const result = await finishLichessLogin({ code, verifier: flow.verifier }, lichess);
    if (!result.ok) {
      console.error(`[lichess] sign-in failed: ${result.reason}`);
      return lichessFail(res, result.reason, flow.next);
    }
    res.set('Cache-Control', 'no-store');
    res.append('Set-Cookie', clearFlowCookieHeader(secureCookies));
    // In the fragment, so the one-time token is never sent to any server or written in a log.
    res.redirect(302, `/login#lichess=${encodeURIComponent(result.tokenHash)}&next=${encodeURIComponent(flow.next)}${flow.from ? `&from=${encodeURIComponent(flow.from)}` : ''}`);
  });

  app.use(express.json({ limit: '100kb' }));

  // Eagerly initialize and verify database connection
  try {
    getDb();
    getMeta();
  } catch (err) {
    console.error('[Database] Initialization error:', err);
  }

  // Serve dynamic @font-face declarations when Futura font files are provided in public/fonts/
  app.get('/fonts/futura.css', (_req, res) => {
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    if (!fs.existsSync(FONTS_DIR)) {
      res.send('/* Place Futura font files (.woff2/.woff/.ttf/.otf) in public/fonts/ to activate custom @font-face rules. */\n');
      return;
    }
    const formatMap: Record<string, string> = {
      '.woff2': 'woff2',
      '.woff': 'woff',
      '.ttf': 'truetype',
      '.otf': 'opentype',
    };
    const files = fs
      .readdirSync(FONTS_DIR)
      .filter((name) => /\.(woff2|woff|ttf|otf)$/i.test(name) && /^[a-zA-Z0-9._-]+$/.test(name));
    if (files.length === 0) {
      res.send('/* Place Futura font files (.woff2/.woff/.ttf/.otf) in public/fonts/ to activate custom @font-face rules. */\n');
      return;
    }
    const rules = files.map((file) => {
      const ext = path.extname(file).toLowerCase();
      const fmt = formatMap[ext] ?? 'woff2';
      const lower = file.toLowerCase();
      const weight = lower.includes('bold') ? 700 : lower.includes('medium') || lower.includes('500') ? 500 : 400;
      const style = lower.includes('italic') || lower.includes('oblique') ? 'italic' : 'normal';
      return `@font-face {\n  font-family: "Futura";\n  src: url("/fonts/${encodeURIComponent(file)}") format("${fmt}");\n  font-weight: ${weight};\n  font-style: ${style};\n  font-display: swap;\n}`;
    });
    res.send(rules.join('\n\n') + '\n');
  });

  app.get('/api/health', (_req, res) => {
    try {
      const meta = getMeta();
      res.json({
        ok: true,
        totalPuzzles: meta.totalPuzzles,
        dbSizeBytes: meta.dbSizeBytes,
      });
    } catch (err) {
      res.status(503).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Database unavailable',
      });
    }
  });

  app.get('/api/stats', (_req, res) => {
    try {
      const meta = getMeta();
      res.json({
        totalPuzzles: meta.totalPuzzles,
        dbSizeBytes: meta.dbSizeBytes,
        byDifficulty: meta.byDifficulty,
        byTheme: meta.byTheme,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load database stats',
      });
    }
  });

  // Woodpecker sets and Blindfold levels depend on the plan (guest, signed in, Premium): see src/utils/access.ts.
  const rawTierOf = createTierLookup({
    url: process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL,
    key: process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || DEFAULT_SUPABASE_KEY,
  });

  // Safety net for the webhook: when a Premium person's subscription has ended in Dodo and no event turned Premium off, the
  // plan is set to free here (Dodo is asked at most every 30 minutes per person; a plan is never taken away on a guess).
  const premiumGuard = payments.checkout && paymentStore ? createPremiumGuard({ store: paymentStore, api: payments.checkout, onDowngraded: (id) => rawTierOf.forget(id) }) : null;
  const tierOf: typeof rawTierOf = Object.assign(
    async (authorization: string | undefined) => {
      const visitor = await rawTierOf(authorization);
      if (premiumGuard && visitor.ok && visitor.tier === 'premium' && visitor.userId && (await premiumGuard(visitor.userId))) {
        console.log('[payments] Premium turned off: the subscription has ended in Dodo');
        return rawTierOf(authorization);
      }
      return visitor;
    },
    { forget: (id: string) => rawTierOf.forget(id) },
  );

  // "Forgot password?" (see server/passwordReset.ts). Off until RESEND_API_KEY is set: the login page asks here whether to show it.
  const reset = loadResetSettings(process.env, siteUrl, supabaseUrl);
  const mayAskForReset = createResetLimiter();
  app.get('/api/auth/reset', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ on: reset !== null });
  });
  app.post('/api/auth/reset', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!reset) {
      res.status(503).json({ error: RESET_FAILED });
      return;
    }
    const email = cleanEmail(req.body?.email);
    if (!email) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const visitor = req.header('cf-connecting-ip') ?? req.header('x-forwarded-for')?.split(',')[0].trim() ?? req.socket.remoteAddress ?? '';
    if (!mayAskForReset(email, visitor)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a while and try again.' });
      return;
    }
    const lang = isLocalizedLang(String(req.body?.lang)) ? (req.body.lang as SiteLang) : 'en';
    const outcome = await sendPasswordReset(email, lang, reset);
    console.log(`[reset] ${outcome}`);
    // The same answer for an address without an account: nobody learns from it who has one.
    if (outcome === 'failed') res.status(502).json({ error: RESET_FAILED });
    else res.json({ ok: true });
  });

  // The daily puzzle by email (see server/dailyMail.ts): on with the same keys as the password email.
  const dailyMails = reset
    ? createDailyMails({
        settings: reset,
        limit: Number(process.env.DAILY_MAIL_LIMIT) || MOST_A_DAY,
        puzzleOf: (day) => {
          try {
            return pickDailyPuzzle(getDb(), day) ?? null;
          } catch (err) {
            console.error('[daily mail] no puzzle:', err instanceof Error ? err.message : err);
            return null;
          }
        },
      })
    : null;
  // A signed-in player is here, or a new account answers whether it wants it. Back comes how it stands: on, off, new (never asked) or closed.
  app.post('/api/daily-mail', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!dailyMails) {
      res.json({ state: 'closed' });
      return;
    }
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok || !visitor.userId) {
      res.status(401).json({ error: 'Sign in first.' });
      return;
    }
    try {
      const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? (req.body as Record<string, unknown>) : {};
      res.json({ state: await dailyMails.tell(visitor.userId, body, visitor.tier === 'premium') });
    } catch (err) {
      console.error('[daily mail]', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'The account could not be reached.' });
    }
  });
  // From an email: `off` by the page /unsubscribe and by the "Unsubscribe" button of the mail program, `opened` by the page of the
  // puzzle. Only a POST changes anything, because mail programs open the links of an email to check them.
  for (const what of ['off', 'opened'] as const) {
    app.post(`/api/daily-mail/${what}`, async (req, res) => {
      res.set('Cache-Control', 'no-store');
      try {
        const ok = dailyMails !== null && (await dailyMails[what](req.query.u, req.query.t));
        res.status(ok ? 200 : 400).json({ ok });
      } catch (err) {
        console.error('[daily mail]', err instanceof Error ? err.message : err);
        res.status(502).json({ ok: false });
      }
    });
  }
  // Rings the bell: .github/workflows/daily-mail.yml calls it every hour, so that the emails also go out while nobody is on the site
  // and the server would sleep. Anybody may ring: it only sends what is due anyway.
  app.post('/api/daily-mail/run', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ ok: true });
    void dailyMails?.run();
  });
  if (dailyMails) {
    setTimeout(() => void dailyMails.run(), 60_000).unref();
    setInterval(() => void dailyMails.run(), 30 * 60_000).unref();
  }

  // Premium as a gift by a link (see server/gifts.ts). The page /gift/<code> asks what there is, and takes it for the signed-in account.
  const giftKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  const giftPlans = giftKey ? createPaymentStore({ url: supabaseUrl, serviceKey: giftKey }) : null;
  const gifts = giftPlans
    ? createGifts({
        supabaseUrl,
        serviceKey: giftKey,
        setTier: async (userId, tier) => {
          await giftPlans.apply({ kind: 'set-tier', userId, tier });
          // The server remembers a plan for a minute.
          tierOf.forget(userId);
        },
      })
    : null;
  for (const method of ['get', 'post'] as const) {
    app[method]('/api/gift/:code', async (req, res) => {
      res.set('Cache-Control', 'private, no-store');
      if (!gifts) {
        res.json({ state: 'unknown' });
        return;
      }
      const visitor = await tierOf(req.headers.authorization);
      if (!visitor.ok) {
        res.status(visitor.status).json({ error: visitor.error });
        return;
      }
      const { userId, tier } = visitor;
      if (method === 'post' && !userId) {
        // Not signed in, or Supabase could not be asked who this is.
        res.status(tier === 'guest' ? 401 : 503).json({ error: tier === 'guest' ? 'Sign in first.' : 'Your account could not be checked just now. Please try again.' });
        return;
      }
      try {
        const answer = method === 'post' ? await gifts.take(req.params.code, { userId: userId!, tier }) : await gifts.look(req.params.code, { userId, tier });
        if (method === 'post') console.log(`[gift] ${answer.state}`);
        res.json(answer);
      } catch (err) {
        console.error('[gift]', err instanceof Error ? err.message : err);
        res.status(502).json({ error: 'The account could not be reached.' });
      }
    });
  }
  const endGifts = () =>
    void gifts?.expire().then(
      (back) => back.length > 0 && console.log(`[gift] ended for ${back.length}`),
      (err) => console.error('[gift] could not look for the ended ones:', err instanceof Error ? err.message : err),
    );
  if (gifts) {
    setTimeout(endGifts, 45_000).unref();
    setInterval(endGifts, 30 * 60_000).unref();
  }

  // What the Pricing page needs: which Get Premium buttons work (the monthly and the yearly product are set up), and the free
  // days a new subscription starts with: 0 for an account that has had them.
  app.get('/api/premium', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    let trialDays = paymentStore ? PREMIUM_TRIAL_DAYS : 0;
    const visitor = await tierOf(req.headers.authorization);
    // A sign-in that has just run out: the page renews it and asks again. Answering as for a stranger would promise free days
    // to somebody who has had them.
    if (!visitor.ok && visitor.status === 401) {
      res.status(401).json({ error: visitor.error });
      return;
    }
    if (!visitor.ok) trialDays = 0;
    if (visitor.ok && visitor.userId && paymentStore) {
      try {
        trialDays = await trialDaysFor(paymentStore, visitor.userId);
      } catch (err) {
        // Not known just now: the page then promises nothing, and the checkout asks again.
        console.error('[payments] could not read the trial', err instanceof Error ? err.message : err);
        trialDays = 0;
      }
    }
    res.json({
      monthly: Boolean(payments.checkout?.offers['premium:monthly']),
      yearly: Boolean(payments.checkout?.offers['premium:yearly']),
      trialDays,
    });
  });

  // Buying Premium: makes a Dodo checkout for the signed-in person and gives back its address. The person's id comes
  // from the verified sign-in token, never from the request, so a payment can only ever be for the one who asks.
  app.post('/api/checkout', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const config = payments.checkout;
    if (!config) {
      res.status(503).json({ error: 'Buying is not open yet.' });
      return;
    }
    const offer = typeof req.body?.offer === 'string' ? req.body.offer : '';
    const productId = Object.hasOwn(config.offers, offer) ? config.offers[offer] : undefined;
    if (!productId) {
      res.status(400).json({ error: 'There is nothing to buy with that name.' });
      return;
    }
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    if (visitor.tier === 'guest') {
      res.status(401).json({ error: 'Sign in to buy.' });
      return;
    }
    if (!visitor.userId) {
      res.status(503).json({ error: 'Your account could not be checked just now. Please try again.' });
      return;
    }
    if (visitor.tier === 'premium') {
      res.status(409).json({ error: 'You already have Premium.' });
      return;
    }
    try {
      const trialDays = paymentStore ? await trialDaysFor(paymentStore, visitor.userId) : 0;
      // The button said that nothing is charged today: never open a page that charges at once instead.
      if (req.body?.trial === true && trialDays === 0) {
        res.status(409).json({ error: 'This account has already had its free days, so a new subscription starts with a payment.', trialDays: 0 });
        return;
      }
      const url = await createCheckout({
        config,
        offer,
        productId,
        userId: visitor.userId,
        email: visitor.email,
        trialDays,
        // Dodo adds the result of the payment (for example status=succeeded) to the return address.
        returnUrl: `${siteUrl}/pricing?purchase=premium`,
        cancelUrl: `${siteUrl}/pricing`,
      });
      res.json({ url });
    } catch (err) {
      console.error('[payments] checkout failed', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'The payment page could not be opened. Please try again.' });
    }
  });

  // The Premium subscription of the signed-in person, for the account section of the Pricing page, and its cancel. The
  // subscription is found by the id the webhook saved for this person, and Dodo's own record must name the same person.
  // Cancelling stops the renewal; Premium stays until the end of the period that is already paid.
  app.get('/api/subscription', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    if (visitor.tier !== 'premium' || !visitor.userId) {
      res.json(NO_SUBSCRIPTION);
      return;
    }
    if (!payments.checkout || !paymentStore) {
      res.json(NO_SUBSCRIPTION);
      return;
    }
    try {
      res.json(subscriptionView(await subscriptionOf({ store: paymentStore, api: payments.checkout, userId: visitor.userId })));
    } catch (err) {
      console.error('[payments] could not read the subscription', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Your subscription could not be checked just now. Please try again.' });
    }
  });

  app.post('/api/subscription/cancel', async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    if (visitor.tier === 'guest') {
      res.status(401).json({ error: 'Sign in to manage your subscription.' });
      return;
    }
    if (!visitor.userId) {
      res.status(503).json({ error: 'Your account could not be checked just now. Please try again.' });
      return;
    }
    if (!payments.checkout || !paymentStore) {
      res.status(503).json({ error: 'Cancelling is not available just now.' });
      return;
    }
    const result = await cancelUserSubscription({ store: paymentStore, api: payments.checkout, userId: visitor.userId });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    console.log('[payments] subscription cancelled for the end of the period');
    res.json(result.view);
  });

  app.get('/api/puzzles/sample', async (req, res) => {
    const query = parseSampleQuery(req.query);
    if (!query.ok) {
      res.status(400).json({ error: query.error });
      return;
    }
    const { count: rawCount, difficulty, mode, motif } = query;

    // A guest gets the trial set only (5 puzzles, see ACCESS.guest); an account gets what its plan allows.
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    const allowed = checkWoodpecker(visitor.tier, { puzzleCount: rawCount as PuzzleCountOption, difficulty, puzzleMode: mode });
    if (!allowed.ok) {
      res.status(403).json({ error: allowed.reason, needs: allowed.needs });
      return;
    }

    try {
      const database = getDb();
      const meta = getMeta();
      const puzzles = samplePuzzlesFromDb(database, difficulty, rawCount, meta, mode, motif);

      // A rare motif at one level may not have enough puzzles for a big set: say how many there are.
      if (motif && puzzles.length < rawCount) {
        res.status(400).json({
          error: `Only ${puzzles.length} puzzles have this motif at this level. Choose a smaller set, another level or Classic.`,
          available: puzzles.length,
        });
        return;
      }
      if (!puzzles || puzzles.length === 0) {
        res.status(500).json({ error: 'Insufficient puzzles available for selected difficulty.' });
        return;
      }

      res.json({
        difficulty,
        mode,
        motif,
        count: puzzles.length,
        puzzles,
      });
    } catch (err) {
      console.error('Failed to sample puzzles:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to sample puzzles',
      });
    }
  });

  // The puzzles of a saved Woodpecker set, by their ids and in the same order (src/utils/savedSets.ts). For an account of any plan: a set
  // that was started stays the player's, also after Premium.
  app.post('/api/puzzles/set', async (req, res) => {
    const ids = parseSetIds(req.body);
    if (!ids) {
      res.status(400).json({ error: 'ids must be 1 to 1000 puzzle ids.' });
      return;
    }
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    if (visitor.tier === 'guest') {
      res.status(403).json({ error: 'Log in to open your saved sets.' });
      return;
    }
    try {
      const find = getDb().prepare('SELECT * FROM puzzles WHERE puzzle_id = ?');
      const rows = ids.map((id) => find.get(id) as RawPuzzleRow | undefined);
      res.json({ puzzles: rows.filter((row): row is RawPuzzleRow => Boolean(row)).map(formatPuzzle) });
    } catch (err) {
      console.error('Failed to read a saved set:', err);
      res.status(500).json({ error: 'Could not load puzzles. Check your connection.' });
    }
  });

  // Puzzles for Streak and Race: one per rating step, easy first, from every puzzle in the database.
  app.get('/api/puzzles/ladder', (req, res) => {
    const params = parseLadderParams(req.query);
    if (!params) {
      res.status(400).json({
        error: 'Invalid ladder request. start 0-3200, step 5-100 and count 1-60 must be whole numbers.',
      });
      return;
    }
    try {
      const puzzles = pickLadderPuzzles(getDb(), params).map(formatPuzzle);
      // A motif may have no puzzle at all near a rating (a mate in one at 2500): the page then says so.
      if (puzzles.length === 0 && !params.motif) {
        res.status(500).json({ error: 'No puzzles available for this rating range.' });
        return;
      }
      res.json({ ...params, puzzles });
    } catch (err) {
      console.error('Failed to build puzzle ladder:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to build puzzle ladder',
      });
    }
  });

  // The player's recent games from Lichess or Chess.com, for "Puzzles from your games" (the engine runs in the browser).
  app.get('/api/own-games', async (req, res) => {
    const query = parseOwnGamesQuery(req.query);
    if (!query.ok) {
      res.status(400).json({ error: query.error });
      return;
    }
    // Everybody may search their newest games; more than that is Premium, and so are the later parts of a bigger search.
    const count = query.until > 0 ? Math.max(...ALL_GAMES_COUNTS) : query.max;
    if (!checkGamesCount('guest', count).ok) {
      const visitor = await tierOf(req.headers.authorization);
      if (!visitor.ok) {
        res.status(visitor.status).json({ error: visitor.error });
        return;
      }
      const allowed = checkGamesCount(visitor.tier, count);
      if (!allowed.ok) {
        res.status(403).json({ error: allowed.reason, needs: allowed.needs });
        return;
      }
    }
    const result = await fetchOwnGames(query.site, query.user, query.max, fetch, { since: query.since, until: query.until });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.set('Cache-Control', 'private, max-age=60');
    res.json({ games: result.games });
  });

  // One game from its link on Chess.com or Lichess, for Board Analysis. Free, no account needed.
  app.get('/api/game-link', async (req, res) => {
    const query = parseGameLinkQuery(req.query);
    if (!query.ok) {
      res.status(400).json({ error: query.error });
      return;
    }
    const result = await fetchLinkedGame(query.link, query.user, fetch);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.set('Cache-Control', 'private, max-age=60');
    res.json({ pgn: result.pgn, white: result.white, black: result.black });
  });

  // The daily puzzle: the same mate in 2 for everybody today (UTC), a new one tomorrow. Free, no account needed.
  app.get('/api/puzzles/daily', (_req, res) => {
    try {
      const now = new Date();
      const day = dayKey(now);
      const row = pickDailyPuzzle(getDb(), day);
      if (!row) {
        res.status(500).json({ error: 'No daily puzzle available.' });
        return;
      }
      res.set('Cache-Control', `public, max-age=${Math.min(3600, secondsUntilNextDay(now))}`);
      res.json({ day, puzzle: formatPuzzle(row) });
    } catch (err) {
      console.error('Failed to pick the daily puzzle:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pick the daily puzzle' });
    }
  });

  // A past daily puzzle (/daily/2026-12-07). Only days before today: today's answer is not given away.
  app.get('/api/puzzles/daily/:day', (req, res) => {
    const day = req.params.day;
    if (!isArchiveDay(day)) {
      res.status(404).json({ error: 'There is no archived daily puzzle for that day.' });
      return;
    }
    try {
      const row = pickDailyPuzzle(getDb(), day);
      if (!row) {
        res.status(404).json({ error: 'There is no archived daily puzzle for that day.' });
        return;
      }
      // A past day never changes.
      res.set('Cache-Control', 'public, max-age=86400');
      res.json({ day, puzzle: formatPuzzle(row) });
    } catch (err) {
      console.error('Failed to read an archived daily puzzle:', err);
      res.status(500).json({ error: 'Failed to read the puzzle' });
    }
  });

  // Puzzles for Blindfold: random mate in 1, 2 or 3 puzzles, limited by the number of pieces on the board.
  app.get('/api/puzzles/blindfold', async (req, res) => {
    const params = parseBlindfoldParams(req.query);
    if (!params) {
      res.status(400).json({
        error: 'Invalid blindfold request. maxPieces must be 6, 7, 8, 10 or 32, count 1-20 and mateIn 1, 2 or 3.',
      });
      return;
    }
    const visitor = await tierOf(req.headers.authorization);
    if (!visitor.ok) {
      res.status(visitor.status).json({ error: visitor.error });
      return;
    }
    const allowed = checkBlindfoldLevel(visitor.tier, params.maxPieces as BlindfoldLevel);
    if (!allowed.ok) {
      res.status(403).json({ error: allowed.reason, needs: allowed.needs });
      return;
    }
    const longMate = checkBlindfoldMateIn(visitor.tier, (params.mateIn ?? 1) as MateIn);
    if (!longMate.ok) {
      res.status(403).json({ error: longMate.reason, needs: longMate.needs });
      return;
    }
    // A guest's trial round is short (utils/guestTrial.ts).
    if (visitor.tier === 'guest' && params.count > GUEST_BLINDFOLD_ROUND) {
      res.status(401).json({ error: 'Create a free account or sign in to play a full round.', needs: 'free' });
      return;
    }
    try {
      const puzzles = pickBlindfoldPuzzles(getDb(), params).map(formatPuzzle);
      if (puzzles.length === 0) {
        res.status(500).json({ error: 'No puzzles available for this level.' });
        return;
      }
      res.json({ ...params, puzzles });
    } catch (err) {
      console.error('Failed to pick blindfold puzzles:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to pick blindfold puzzles',
      });
    }
  });

  // The page of the tablebase became Board Analysis: old links and bookmarks go to the new address.
  app.get(['/tablebase', '/tablebase/'], (req, res) => {
    const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    res.redirect(301, `/analysis${query}`);
  });

  // English has no prefix (/woodpecker, not /en/woodpecker), but people type /en anyway: send them to the English
  // address for good instead of a 404 page.
  app.get(/^\/en(?:\/.*)?$/, (req, res) => {
    const rest = req.path.slice(3) || '/';
    res.redirect(301, rest + req.originalUrl.slice(req.path.length));
  });

  // Chess Legends became Chess World Champions (/legends -> /world-champions), in every language: old links,
  // bookmarks and search results go to the new address of the same page.
  app.get(/^(\/[a-z]{2})?\/legends(\/.*)?$/, (req, res) => {
    const m = req.path.match(/^(\/[a-z]{2})?\/legends(\/.*)?$/)!;
    res.redirect(301, `${m[1] ?? ''}/world-champions${m[2] ?? ''}` + req.originalUrl.slice(req.path.length));
  });

  // Loose Pieces was a game in Challenges for one day.
  app.get(/^(\/[a-z]{2})?\/loose-pieces\/?$/, (req, res) => {
    res.redirect(301, `${req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? ''}/puzzles`);
  });

  // The e-books are gone from the site: old links and search results go to Home, in every language.
  app.get(/^(\/[a-z]{2})?\/ebooks\/?$/, (req, res) => {
    res.redirect(301, req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? '/');
  });

  // The address of today (/daily/2026-12-30, from the daily email) opens the daily puzzle; from tomorrow it is a page of the archive.
  app.get(/^(\/[a-z]{2})?\/daily\/\d{4}-\d{2}-\d{2}\/?$/, (req, res, next) => {
    const m = req.path.match(/^(\/[a-z]{2})?\/daily\/([\d-]{10})/)!;
    if (m[2] !== dayKey(new Date())) return next();
    res.set('Cache-Control', 'no-store').redirect(302, `${m[1] ?? ''}/daily` + req.originalUrl.slice(req.path.length));
  });

  // The Library is gone: its lessons are with the trainers and in Tools: old links and search results go there, in every language.
  app.get(/^(\/[a-z]{2})?\/library\/?$/, (req, res) => {
    res.redirect(301, `${req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? ''}/tools`);
  });

  // The daily blindfold puzzle is gone from the site: old links go to Blindfold Tactics, in every language.
  app.get(/^(\/[a-z]{2})?\/blindfold\/daily\/?$/, (req, res) => {
    res.redirect(301, `${req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? ''}/blindfold/tactics`);
  });

  // Puzzle Race became Puzzle Survival: old links and bookmarks go there, in every language.
  app.get(/^(\/[a-z]{2})?\/race\/?$/, (req, res) => {
    res.redirect(301, `${req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? ''}/survival` + req.originalUrl.slice(req.path.length));
  });

  // Play vs Computer is gone from the site (Blindfold vs Computer stays): old links go to Home, in every language.
  app.get(/^(\/[a-z]{2})?\/play\/?$/, (req, res) => {
    res.redirect(301, req.path.match(/^\/[a-z]{2}(?=\/)/)?.[0] ?? '/');
  });

  // A short address for one Mate in 2 puzzle, for comments and videos: /mate-in-2/30 opens /mate-in-2?p=30, in every
  // language. The page stays one address for search engines (its canonical link has no number).
  app.get(/^(\/[a-z]{2})?\/mate-in-2\/\d{1,5}\/?$/, (req, res) => {
    const m = req.path.match(/^(\/[a-z]{2})?\/mate-in-2\/(\d{1,5})\/?$/)!;
    const query = req.originalUrl.slice(req.path.length).replace(/^\?/, '&');
    res.redirect(301, `${m[1] ?? ''}/mate-in-2?p=${Number(m[2])}${query.length > 1 ? query : ''}`);
  });

  // Endgame tablebase (Lichess Syzygy, up to 7 pieces). The Endgame Trainer checks the moves of the player with it. Answers are kept for a day.
  const tablebase = createTablebase({ baseUrl: process.env.TABLEBASE_URL });
  app.get('/api/tablebase', async (req, res) => {
    const lookup = await tablebase.lookup(req.query.fen);
    if (!lookup.ok) {
      res.status(lookup.status).json({ error: lookup.error });
      return;
    }
    res.set('Cache-Control', 'public, max-age=3600');
    res.json(lookup.result);
  });

  app.get('/api/puzzles', (req, res) => {
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.toLowerCase() : 'medium';
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      res.status(400).json({ error: 'Invalid difficulty.' });
      return;
    }
    const rawLimit = Number(req.query.limit ?? 20);
    const rawOffset = Number(req.query.offset ?? 0);
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 200 ? rawLimit : 20;
    const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

    try {
      const database = getDb();
      const hasDiffCol = hasColumn(database, 'puzzles', 'difficulty');
      const hasIdCol = hasColumn(database, 'puzzles', 'id');
      const hasThemes = hasColumn(database, 'puzzles', 'themes');

      let rows: RawPuzzleRow[];
      if (hasDiffCol && hasIdCol) {
        const diffCode = DIFFICULTY_TO_CODE[difficulty];
        rows = database
          .prepare(
            `SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes, num_moves
             FROM puzzles
             WHERE difficulty = ?
             ORDER BY id ASC
             LIMIT ? OFFSET ?`
          )
          .all(diffCode, limit, offset) as RawPuzzleRow[];
      } else {
        const ratingRange = DIFFICULTY_RATING_RANGES[difficulty] ?? DIFFICULTY_RATING_RANGES.medium;
        const themeCondition = endgameCondition(database, hasThemes);
        rows = database
          .prepare(
            `SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
             FROM puzzles
             WHERE rating >= ? AND rating < ? ${themeCondition}
             ORDER BY rating ASC
             LIMIT ? OFFSET ?`
          )
          .all(ratingRange.minRating, ratingRange.maxRating, limit, offset) as RawPuzzleRow[];
      }

      res.json({
        difficulty,
        limit,
        offset,
        puzzles: rows.map(formatPuzzle),
      });
    } catch (err) {
      console.error('Failed to query puzzles:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to query puzzles',
      });
    }
  });

  // For search engines: robots.txt and sitemap.xml. SITE_URL (default https://chesstacticsguide.com) is
  // the address written into canonical links and the sitemap.
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(robotsTxt(siteUrl));
  });
  app.get('/sitemap.xml', (_req, res) => {
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(sitemapXml(siteUrl));
  });

  // IndexNow (server/indexnow.ts): the key file proves the site sends the lists. After each deploy all pages are
  // announced once; every day just after midnight UTC, the pages the new daily puzzle changes.
  app.get(`/${INDEXNOW_KEY}.txt`, (_req, res) => {
    res.type('text/plain').set('Cache-Control', 'public, max-age=86400').send(INDEXNOW_KEY);
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && isPublicSite(siteUrl)) {
    setTimeout(() => {
      void submitIndexNow(siteUrl, allUrls(siteUrl)).then((status) => console.log(`IndexNow: all pages sent (${status ?? 'failed'})`));
    }, 60_000);
    const scheduleDaily = () => {
      const now = Date.now();
      const next = Math.ceil((now + 1) / 86_400_000) * 86_400_000 + 5 * 60_000;
      setTimeout(() => {
        void submitIndexNow(siteUrl, dailyUrls(siteUrl)).then((status) => console.log(`IndexNow: daily pages sent (${status ?? 'failed'})`));
        scheduleDaily();
      }, next - now);
    };
    scheduleDaily();
  }
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    // Files whose name has a content hash (Vite's /assets/name-AbCd1234.js) never change, so browsers can
    // keep them for a year. Other static files (piece images, the logo) are kept for a day. The page
    // itself is always re-checked, so a new deploy shows up on the next visit.
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          const hashed = /[\\/]assets[\\/][^\\/]+-[A-Za-z0-9_-]{8}\.(js|css|woff2)$/.test(filePath);
          // Pieces, fonts, sounds, and the screenshots of Home almost never change: a month.
          const stable = /[\\/](pieces|fonts|sounds|welcome)[\\/]/.test(filePath);
          res.setHeader(
            'Cache-Control',
            hashed ? 'public, max-age=31536000, immutable' : stable ? 'public, max-age=2592000' : 'public, max-age=86400',
          );
        },
      }),
    );
    // The page: index.html with the title, description and canonical address of the path asked for.
    // A path the app does not have still shows Home (as before), but with status 404.
    const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    const manifest = readManifest(distDir);
    // One address per page: "/tactics/fork/" moves for good to "/tactics/fork" (search engines would count both).
    app.get('*', (req, res, next) => {
      if (req.path.length > 1 && req.path.endsWith('/')) {
        const clean = req.path.replace(/\/+$/, '');
        if (pageFor(splitLangPath(clean).path)) {
          res.redirect(301, clean + req.originalUrl.slice(req.path.length));
          return;
        }
      }
      next();
    });
    /** Today's puzzle for the text of /daily, so the page a search engine reads is new every day. */
    const dailyToday = (): DailyToday | undefined => {
      try {
        const day = dayKey(new Date());
        const row = pickDailyPuzzle(getDb(), day);
        return row ? { day, side: sideToPlay(row.fen) } : undefined;
      } catch {
        return undefined;
      }
    };
    /** A past daily puzzle for the text of its archive page. */
    const archived = (path: string): ArchivePuzzle | undefined => {
      const day = archiveDayOf(path);
      if (!day) return undefined;
      try {
        const row = pickDailyPuzzle(getDb(), day);
        return row ? { day, puzzle: solvePuzzle(row.fen, row.moves.trim().split(/\s+/)), rating: row.rating, id: row.puzzle_id } : undefined;
      } catch {
        return undefined;
      }
    };
    app.get('*', (req, res) => {
      // /ru/woodpecker is the Woodpecker page in Russian: the same page, its text and head in that language.
      const { lang, path: pagePath } = splitLangPath(req.path);
      const found = pageFor(pagePath);
      // The link of a challenge says in its preview what there is to beat (WhatsApp, Instagram...).
      const challenge = pagePath === '/sprint' ? decodeChallenge('sprint', req.query.vs) : pagePath === '/streak' ? decodeChallenge('streak', req.query.vs) : null;
      const page = found && challenge ? { ...found, ...challengePreview(challenge) } : found;
      // A page that exists only in English (pricing, legal pages, the archive, login...) has no /sr/... version:
      // send it to the English address for good, so search engines do not find hundreds of noindex copies.
      if (page && lang !== 'en' && !isLocalized(page)) {
        res.redirect(301, pagePath + req.originalUrl.slice(req.path.length));
        return;
      }
      const english = page ? contentFor(pagePath, pagePath === '/daily' ? dailyToday() : undefined, archived(pagePath)) : undefined;
      const content = english && lang !== 'en' && isLocalized(page!) ? translateHtml(english, lang) : english;
      const language = { lang, translate: translator(lang) };
      res
        .status(page ? 200 : 404)
        .set('Cache-Control', 'no-cache')
        .type('html')
        .send(renderPage(template, page, siteUrl, content, preloadTags(manifest, pagePath, lang), language, challenge ? `vs=${encodeChallenge(challenge)}` : undefined));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chess Tactics Guide server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
