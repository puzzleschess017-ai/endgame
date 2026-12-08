import TheoryPage from './TheoryPage';
import { GUIDES } from '../../theory/guides';

/** /guides and /guides/<name>. */
export default function GuidesPage() {
  return <TheoryPage collection={GUIDES} />;
}
