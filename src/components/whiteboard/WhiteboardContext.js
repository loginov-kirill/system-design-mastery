import { createContext, useContext } from 'react';

export const WhiteboardActionsContext = createContext(null);

export function useWhiteboardActions() {
  return useContext(WhiteboardActionsContext);
}
