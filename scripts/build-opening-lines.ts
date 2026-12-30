// Writes src/utils/openingLines.ts, the lines of the Opening Trainer ready to use: npx tsx scripts/build-opening-lines.ts
import { writeFileSync } from 'node:fs';
import { openingLinesFile } from '../src/utils/trainerOpeningsSource.ts';

writeFileSync(new URL('../src/utils/openingLines.ts', import.meta.url), openingLinesFile());
