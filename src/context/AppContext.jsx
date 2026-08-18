import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [completedLabs, setCompletedLabs] = useState(() => {
    const saved = localStorage.getItem('sysarch_completed_labs');
    return saved ? JSON.parse(saved) : [];
  });

  const [favoriteLabs, setFavoriteLabs] = useState(() => {
    const saved = localStorage.getItem('sysarch_favorite_labs');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('sysarch_completed_labs', JSON.stringify(completedLabs));
  }, [completedLabs]);

  useEffect(() => {
    localStorage.setItem('sysarch_favorite_labs', JSON.stringify(favoriteLabs));
  }, [favoriteLabs]);

  const markLabCompleted = (path) => {
    if (!completedLabs.includes(path)) {
      setCompletedLabs([...completedLabs, path]);
    }
  };

  const isLabCompleted = (path) => completedLabs.includes(path);

  const toggleFavoriteLab = (path) => {
    setFavoriteLabs((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const isLabFavorite = (path) => favoriteLabs.includes(path);

  return (
    <AppContext.Provider
      value={{
        completedLabs,
        markLabCompleted,
        isLabCompleted,
        favoriteLabs,
        toggleFavoriteLab,
        isLabFavorite,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}
