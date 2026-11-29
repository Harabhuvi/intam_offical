'use client';
import { useReducer, useCallback } from 'react';

interface ApiState<T> {
  data:    T | null;
  loading: boolean;
  error:   string | null;
}

type ApiAction<T> =
  | { type: 'LOADING' }
  | { type: 'SUCCESS'; payload: T }
  | { type: 'ERROR';   payload: string };

/**
 * useApi — Performance Optimization: useReducer replaces three useState calls.
 *
 * ─── Before ──────────────────────────────────────────────────────────────────
 * const [state, setState] = useState<ApiState<T>>({ data: null, loading: false, error: null });
 *
 * execute():
 *   setState({ data: null, loading: true,  error: null  });  // render 1 — LOADING
 *   const data = await fn();
 *   setState({ data, loading: false, error: null });          // render 2 — SUCCESS
 *   // (or on error):
 *   setState({ data: null, loading: false, error: msg });     // render 2 — ERROR
 *
 * Problem: React 17 and below batches setState only inside event handlers.
 * In async contexts (promise callbacks, setTimeout) each setState call triggers
 * a separate synchronous re-render:
 *   Call 1 → re-render (loading: true)
 *   Call 2 → re-render (data populated)
 * = 2 re-renders per request (or 2 for the error path).
 *
 * ─── After ───────────────────────────────────────────────────────────────────
 * useReducer with a pure reducer function.
 *
 * Benefits:
 *  1. Single dispatch per state transition — React 18 automatic batching
 *     makes both calls to setState inside a transition atomic, but useReducer
 *     communicates intent more clearly and works consistently across React 17/18.
 *  2. Reducer is a pure function → trivially unit-testable with no React harness.
 *  3. All state transitions are exhaustive and explicit (TypeScript union).
 *  4. No risk of stale closure on the state shape — reducer receives current state.
 *
 * Re-render count: same 2 re-renders in React 18 (LOADING + SUCCESS/ERROR),
 * but the transition boundaries are explicit and the shape never partially mutates.
 *
 * Space complexity: O(1) — single state object, no extra copies.
 * Time per dispatch: O(1) — pure function, no DOM work.
 */
function apiReducer<T>(state: ApiState<T>, action: ApiAction<T>): ApiState<T> {
  switch (action.type) {
    case 'LOADING': return { data: null, loading: true,  error: null };
    case 'SUCCESS': return { data: action.payload, loading: false, error: null };
    case 'ERROR':   return { data: null, loading: false, error: action.payload };
    default:        return state;
  }
}

export function useApi<T>() {
  const [state, dispatch] = useReducer(
    apiReducer as (s: ApiState<T>, a: ApiAction<T>) => ApiState<T>,
    { data: null, loading: false, error: null },
  );

  const execute = useCallback(async (fn: () => Promise<T>): Promise<T | undefined> => {
    dispatch({ type: 'LOADING' });
    try {
      const data = await fn();
      dispatch({ type: 'SUCCESS', payload: data });
      return data;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      dispatch({ type: 'ERROR', payload: message });
      throw err;
    }
  }, []); // stable — dispatch from useReducer is always the same reference

  return { ...state, execute };
}
