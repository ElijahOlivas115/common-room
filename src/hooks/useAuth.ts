
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "../services/supabase";

import {
  signIn,
  signOut,
  getPlayer,
  getFamilyPlayers,
} from "../services/authService";

import type { Player } from "../core/types";

export function useAuth() {
  const [session, setSession] =
    useState<Session | null>(null);

  const [player, setPlayer] =
    useState<Player | null>(null);

  const [players, setPlayers] =
    useState<Player[]>([]);

  const [initializing, setInitializing] =
    useState(true);

  const [profileLoading, setProfileLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [profileAttempt, setProfileAttempt] =
    useState(0);

  // Observe authentication state changes.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setInitializing(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  // Retrieve the authorized player's profile.
  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      return;
    }

    async function loadProfile(id: string) {
      setProfileLoading(true);
      setError(null);

      try {
        const [currentPlayer, familyPlayers] =
          await Promise.all([
            getPlayer(id),
            getFamilyPlayers(),
          ]);

        if (!cancelled) {
          setPlayer(currentPlayer);
          setPlayers(familyPlayers);
        }
      } catch (err) {
        if (!cancelled) {
          setPlayer(null);
          setPlayers([]);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your family profile."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    void loadProfile(userId);

    return () => {
      cancelled = true;
    };
  }, [userId, profileAttempt]);

  async function login(
    email: string,
    password: string
  ) {
    setError(null);
    setPlayer(null);
    setPlayers([]);

    await signIn(email, password);
  }

  async function logout() {
    await signOut();

    setSession(null);
    setPlayer(null);
    setPlayers([]);
    setError(null);
  }

  function retryProfile() {
    setError(null);
    setProfileAttempt((previous) => previous + 1);
  }

  const authorizedPlayer =
    session && player?.id === userId
      ? player
      : null;

  return {
    session,
    player: authorizedPlayer,
    players: authorizedPlayer ? players : [],
    loading:
      initializing ||
      (Boolean(session) &&
        (profileLoading ||
          (!authorizedPlayer && !error))),
    error,
    login,
    logout,
    retryProfile,
  };
}
