import { useEffect } from 'react';
import { useScrollStore } from '../store/useScrollStore';

export function useScrollSpy(sectionIds: string[]) {
  const setActiveSection = useScrollStore((s) => s.setActiveSection);

  useEffect(() => {
    if (!('IntersectionObserver' in window) || !sectionIds.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-28% 0px -58% 0px' }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sectionIds, setActiveSection]);

  return useScrollStore((s) => s.activeSection);
}
