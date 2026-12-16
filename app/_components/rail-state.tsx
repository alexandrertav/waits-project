'use client';

import { createContext, useContext, useState } from 'react';

type RailValue = [boolean, React.Dispatch<React.SetStateAction<boolean>>];
const RailState = createContext<RailValue | null>(null);

export function useRailState() {
  const state = useContext(RailState);
  if (!state) throw new Error('RailStateProvider is required');
  return state;
}

export default function RailStateProvider({ children }: { children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <RailState.Provider value={[expanded, setExpanded]}>{children}</RailState.Provider>;
}
