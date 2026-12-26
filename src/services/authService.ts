
import { supabase } from "./supabase";
import type { Player } from "../core/types";

export async function signIn(
  email: string,
  password: string
) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    throw error;
  }
}

export async function getPlayer(
  userId: string
): Promise<Player> {
  const { data, error } = await supabase
    .from("players")
    .select("id, display_name")
    .eq("id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "This account is not an active family member."
    );
  }

  return {
    id: data.id,
    displayName: data.display_name,
  };
}

export async function getFamilyPlayers(): Promise<Player[]> {
  const { data, error } = await supabase
    .from("players")
    .select("id, display_name")
    .eq("is_active", true)
    .order("display_name");

  if (error) {
    throw error;
  }

  return data.map((player) => ({
    id: player.id,
    displayName: player.display_name,
  }));
}
