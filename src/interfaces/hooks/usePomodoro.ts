'use client';

/**
 * INTERFACES LAYER — React Hook
 *
 * usePomodoro manages client-side Pomodoro state by calling the REST API.
 * It bridges the UI components with the application layer (via HTTP).
 * No business logic lives here — all rules are enforced server-side.
 *
 * Allowed imports: application/ DTOs
 */

import { useState, useEffect, useCallback } from 'react';

import type { SessionDto, TimerSettingsDto } from '@/application/dtos/SessionDto';
import type { PhaseTypeValue } from '@/domain/value-objects/PhaseType';

const BASE = '/api';

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Unknown error' })) as { error?: string };
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

interface UsePomodoroReturn {
  currentSession: SessionDto | null;
  sessions: SessionDto[];
  settings: TimerSettingsDto | null;
  phase: PhaseTypeValue;
  isLoading: boolean;
  error: string | null;
  handleStart: () => Promise<void>;
  handlePause: () => Promise<void>;
  handleResume: () => Promise<void>;
  handleComplete: () => Promise<void>;
  handlePhaseChange: (phase: PhaseTypeValue) => void;
  handleSettingsChange: (partial: Partial<TimerSettingsDto>) => void;
}

export function usePomodoro(): UsePomodoroReturn {
  const [currentSession, setCurrentSession] = useState<SessionDto | null>(null);
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [settings, setSettings] = useState<TimerSettingsDto | null>(null);
  const [phase, setPhase] = useState<PhaseTypeValue>('work');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedWorkCount, setCompletedWorkCount] = useState(0);

  // Load initial settings on mount
  useEffect(() => {
    void (async () => {
      try {
        const s = await apiFetch<TimerSettingsDto>(`${BASE}/settings`);
        setSettings(s);
      } catch {
        // settings will default to null and components use hardcoded defaults
      }
    })();
  }, []);

  // Load session history on mount
  useEffect(() => {
    void (async () => {
      try {
        const list = await apiFetch<SessionDto[]>(`${BASE}/sessions`);
        setSessions(list);
        const active = list.find((s) => s.status === 'running' || s.status === 'paused');
        if (active) setCurrentSession(active);
      } catch {
        // non-critical
      }
    })();
  }, []);

  const withLoading = useCallback(
    async (fn: () => Promise<void>): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const handleStart = useCallback(async (): Promise<void> => {
    await withLoading(async () => {
      const session = await apiFetch<SessionDto>(`${BASE}/sessions`, {
        method: 'POST',
        body: JSON.stringify({ phaseType: phase }),
      });
      setCurrentSession(session);
      setSessions((prev) => [session, ...prev]);
    });
  }, [phase, withLoading]);

  const handlePause = useCallback(async (): Promise<void> => {
    if (!currentSession) return;
    await withLoading(async () => {
      const session = await apiFetch<SessionDto>(
        `${BASE}/sessions/${currentSession.id}/pause`,
        { method: 'POST' },
      );
      setCurrentSession(session);
      setSessions((prev) => prev.map((s) => (s.id === session.id ? session : s)));
    });
  }, [currentSession, withLoading]);

  const handleResume = useCallback(async (): Promise<void> => {
    if (!currentSession) return;
    await withLoading(async () => {
      const session = await apiFetch<SessionDto>(
        `${BASE}/sessions/${currentSession.id}/resume`,
        { method: 'POST' },
      );
      setCurrentSession(session);
      setSessions((prev) => prev.map((s) => (s.id === session.id ? session : s)));
    });
  }, [currentSession, withLoading]);

  const handleComplete = useCallback(async (): Promise<void> => {
    if (!currentSession) return;
    await withLoading(async () => {
      const result = await apiFetch<{ session: SessionDto; nextPhase: PhaseTypeValue }>(
        `${BASE}/sessions/${currentSession.id}/complete`,
        {
          method: 'POST',
          body: JSON.stringify({ completedWorkCount }),
        },
      );
      const completed = result.session;
      if (currentSession.phase === 'work') {
        setCompletedWorkCount((c) => c + 1);
      }
      setCurrentSession(null);
      setSessions((prev) => prev.map((s) => (s.id === completed.id ? completed : s)));
      setPhase(result.nextPhase);
    });
  }, [currentSession, completedWorkCount, withLoading]);

  const handlePhaseChange = useCallback((newPhase: PhaseTypeValue): void => {
    setPhase(newPhase);
    // Switching phase resets the active session view (doesn't cancel it)
    setCurrentSession(null);
  }, []);

  const handleSettingsChange = useCallback(
    (partial: Partial<TimerSettingsDto>): void => {
      void withLoading(async () => {
        const updated = await apiFetch<TimerSettingsDto>(`${BASE}/settings`, {
          method: 'PATCH',
          body: JSON.stringify(partial),
        });
        setSettings(updated);
      });
    },
    [withLoading],
  );

  return {
    currentSession,
    sessions,
    settings,
    phase,
    isLoading,
    error,
    handleStart,
    handlePause,
    handleResume,
    handleComplete,
    handlePhaseChange,
    handleSettingsChange,
  };
}
