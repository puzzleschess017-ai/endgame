import { useEffect, useState } from 'react';
import LogoLoader from './LogoLoader';
import { SIGNING_OUT_EVENT } from '../utils/signOut';

/** Covers the whole page with the CTG loader while signing out (see src/utils/signOut.ts). */
export default function SigningOutCover() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const show = () => setOn(true);
    window.addEventListener(SIGNING_OUT_EVENT, show);
    return () => window.removeEventListener(SIGNING_OUT_EVENT, show);
  }, []);
  if (!on) return null;
  return (
    <div className="fixed inset-0 z-[200] bg-[#0d0d0d] flex items-center justify-center" data-testid="signing-out">
      <LogoLoader text="Signing you out…" />
    </div>
  );
}
