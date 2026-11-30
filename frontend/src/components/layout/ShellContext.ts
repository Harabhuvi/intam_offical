'use client';
import { createContext, useContext } from 'react';

const ShellPresenceContext = createContext(false);

export const ShellPresenceProvider = ShellPresenceContext.Provider;

export function useHasPersistentShell(): boolean {
  return useContext(ShellPresenceContext);
}
