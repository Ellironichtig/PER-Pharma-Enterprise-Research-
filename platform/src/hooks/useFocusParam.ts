import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Read a focus query parameter and scroll the matching section into view.
 * Section ids are defined with `scroll-mt-24` so the sticky header does not
 * cover the heading.
 */
export function useFocusParam(name = 'focus'): string | null {
  const [params] = useSearchParams();
  const value = params.get(name);

  useEffect(() => {
    if (!value) return;
    const timer = window.setTimeout(() => {
      const element = document.getElementById(value);
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [value]);

  return value;
}
