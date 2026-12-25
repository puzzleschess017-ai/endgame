import { useState } from 'react';
import { readSavedUsername } from '../utils/profile';
import Drills from './blindfold/Drills';
import Mate from './blindfold/Mate';

/** /blindfold/tactics: the position is shown, the pieces vanish, and you find the mate. A guest has one trial round. */
export default function BlindfoldTacticsPage() {
  const [username] = useState(() => readSavedUsername());
  return <Mate username={username} />;
}

/** /blindfold/drills: short exercises for the board in your head. A guest sees the page with every choice locked. */
export function BlindfoldDrillsPage() {
  const [username] = useState(() => readSavedUsername());
  return <Drills username={username} />;
}
