import { useEffect, useState } from 'react';
import { A11Y_EVENT, computerDelay } from './a11yPrefs';

/** The computer's pause before its move (null: wait for the player), kept up to date with the settings. */
export function useComputerPace(usual: number): number | null {
  const [delay, setDelay] = useState(() => computerDelay(usual));
  useEffect(() => {
    const onChange = () => setDelay(computerDelay(usual));
    window.addEventListener(A11Y_EVENT, onChange);
    return () => window.removeEventListener(A11Y_EVENT, onChange);
  }, [usual]);
  return delay;
}
