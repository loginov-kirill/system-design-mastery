import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [completedLabs, setCompletedLabs] = useState(() => {
    const saved = localStorage.getItem('sysarch_completed_labs');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('sysarch_completed_labs', JSON.stringify(completedLabs));
  }, [completedLabs]);

  const markLabCompleted = (path) => {
    if (!completedLabs.includes(path)) {
      setCompletedLabs([...completedLabs, path]);
    }
  };

  const isLabCompleted = (path) => completedLabs.includes(path);

  return (
    <AppContext.Provider value={{ completedLabs, markLabCompleted, isLabCompleted }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}

