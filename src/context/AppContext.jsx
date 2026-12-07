import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { trackLabEvent } from '../lib/analytics';

const AppContext = createContext(null);

function safeReadArray(key) {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeReadTheme() {
  try {
    const saved = localStorage.getItem('sysarch_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage access errors
  }
  return 'dark';
}

export function AppProvider({ children }) {
  const [completedLabs, setCompletedLabs] = useState(() => safeReadArray('sysarch_completed_labs'));
  const [favoriteLabs, setFavoriteLabs] = useState(() => safeReadArray('sysarch_favorite_labs'));
  const [lastVisitedLab, setLastVisitedLabState] = useState(() => {
    try {
      return localStorage.getItem('sysarch_last_lab') || null;
    } catch {
      return null;
    }
  });
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [theme, setThemeState] = useState(safeReadTheme);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'light' ? '#f7f7f5' : '#0d0e11');
      }
    }
    try {
      localStorage.setItem('sysarch_theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    setThemeState(nextTheme === 'light' ? 'light' : 'dark');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('sysarch_completed_labs', JSON.stringify(completedLabs));
    } catch {
      // ignore storage quota errors
    }
  }, [completedLabs]);

  useEffect(() => {
    try {
      localStorage.setItem('sysarch_favorite_labs', JSON.stringify(favoriteLabs));
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteLabs]);

  const setLastVisitedLab = useCallback((path) => {
    if (!path || !path.startsWith('/learn/')) return;
    setLastVisitedLabState(path);
    try {
      localStorage.setItem('sysarch_last_lab', path);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const markLabCompleted = useCallback((path) => {
    setCompletedLabs((prev) => {
      if (prev.includes(path)) return prev;
      trackLabEvent(path, 'lab_completed');
      return [...prev, path];
    });
  }, []);

  const toggleLabCompleted = useCallback((path) => {
    setCompletedLabs((prev) => {
      const exists = prev.includes(path);
      trackLabEvent(path, exists ? 'lab_uncompleted' : 'lab_completed');
      return exists ? prev.filter((p) => p !== path) : [...prev, path];
    });
  }, []);

  const isLabCompleted = useCallback((path) => completedLabs.includes(path), [completedLabs]);

  const toggleFavoriteLab = useCallback((path) => {
    setFavoriteLabs((prev) => {
      const exists = prev.includes(path);
      trackLabEvent(path, exists ? 'lab_unfavorited' : 'lab_favorited');
      return exists ? prev.filter((p) => p !== path) : [...prev, path];
    });
  }, []);

  const isLabFavorite = useCallback((path) => favoriteLabs.includes(path), [favoriteLabs]);

  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);
  const toggleCommandPalette = useCallback(() => setIsCommandPaletteOpen((prev) => !prev), []);

  const contextValue = useMemo(
    () => ({
      completedLabs,
      markLabCompleted,
      toggleLabCompleted,
      isLabCompleted,
      favoriteLabs,
      toggleFavoriteLab,
      isLabFavorite,
      lastVisitedLab,
      setLastVisitedLab,
      isCommandPaletteOpen,
      openCommandPalette,
      closeCommandPalette,
      toggleCommandPalette,
      theme,
      setTheme,
      toggleTheme,
    }),
    [
      completedLabs,
      markLabCompleted,
      toggleLabCompleted,
      isLabCompleted,
      favoriteLabs,
      toggleFavoriteLab,
      isLabFavorite,
      lastVisitedLab,
      setLastVisitedLab,
      isCommandPaletteOpen,
      openCommandPalette,
      closeCommandPalette,
      toggleCommandPalette,
      theme,
      setTheme,
      toggleTheme,
    ]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  return useContext(AppContext);
}
