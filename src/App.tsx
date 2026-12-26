
import { useState } from "react";

import {
  Armchair,
  CircleUserRound,
  ArrowLeft,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import Navigation from "./components/Navigation";
import Card from "./components/Card";

import HomePage from "./pages/HomePage";
import GamesPage from "./pages/GamesPage";
import ScoresPage from "./pages/ScoresPage";
import FamilyPage from "./pages/FamilyPage";
import LoginPage from "./pages/LoginPage";

import { APP_CONFIG } from "./core/config";
import { getGameById } from "./core/gameRegistry";
import { useAuth } from "./hooks/useAuth";

import type {
  PageId,
  Player,
  PlayerStats,
} from "./core/types";

import "./App.css";
import "./styles/auth.css";

export default function App() {
  const auth = useAuth();

  const [activePage, setActivePage] =
    useState<PageId>("home");

  const [activeGame, setActiveGame] =
    useState<string | null>(null);

  const [logoutError, setLogoutError] =
    useState<string | null>(null);

  const [loggingOut, setLoggingOut] =
    useState(false);

  function navigate(page: PageId) {
    setActiveGame(null);
    setActivePage(page);
    window.scrollTo(0, 0);
  }

  function selectGame(gameId: string) {
    const game = getGameById(gameId);

    if (game?.available) {
      setActiveGame(gameId);
      window.scrollTo(0, 0);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);

    try {
      await auth.logout();
      navigate("home");
    } catch {
      setLogoutError(
        "Unable to sign out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  // Wait for authentication initialization.
  if (auth.loading) {
    return (
      <main className="auth-page">
        <div
          className="auth-status"
          role="status"
        >
          <LoaderCircle
            size={36}
            className="spinner"
          />
          <h2>Opening The Common Room...</h2>
        </div>
      </main>
    );
  }

  // Require a valid authentication session.
  if (!auth.session) {
    return <LoginPage onLogin={auth.login} />;
  }

  // Require an authorized family profile.
  if (!auth.player) {
    return (
      <main className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <h2>Unable to enter</h2>

            <p className="auth-error" role="alert">
              {auth.error ??
                "Your family profile could not be loaded."}
            </p>

            <button
              className="primary-button"
              onClick={auth.retryProfile}
            >
              Try again
            </button>

            <button
              className="primary-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              Sign out
            </button>

            {logoutError && (
              <p className="auth-error" role="alert">
                {logoutError}
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  const player = auth.player;

  const selectedGame = activeGame
    ? getGameById(activeGame)
    : undefined;

  // Temporary placeholders until gameplay
  // services are implemented.
  const stats: PlayerStats[] = auth.players.map(
    (familyPlayer) => ({
      playerId: familyPlayer.id,
      score: 0,
      wordsFound: 0,
      exclusiveWords: 0,
      pangrams: 0,
    })
  );

  const familyProgress = {
    wordsFound: 0,
    totalWords: 0,
  };

  function renderPage(currentPlayer: Player) {
    if (selectedGame) {
      return (
        <div className="page">
          <button
            className="back-button"
            onClick={() => navigate(activePage)}
          >
            <ArrowLeft size={20} />
            Back
          </button>

          <header className="page-heading">
            <h1>{selectedGame.name}</h1>
            <p>{selectedGame.description}</p>
          </header>

          <Card title="Under development">
            <p>
              Our first game is coming to life!
              The gameplay interface will appear here.
            </p>
          </Card>
        </div>
      );
    }

    switch (activePage) {
      case "home":
        return (
          <HomePage
            player={currentPlayer}
            familyProgress={familyProgress}
            onSelectGame={selectGame}
          />
        );

      case "games":
        return (
          <GamesPage onSelectGame={selectGame} />
        );

      case "scores":
        return (
          <ScoresPage
            players={auth.players}
            stats={stats}
            currentPlayerId={currentPlayer.id}
          />
        );

      case "family":
        return (
          <FamilyPage
            players={auth.players}
            stats={stats}
            familyProgress={familyProgress}
          />
        );
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => navigate("home")}
            aria-label="The Common Room home"
          >
            <Armchair size={28} aria-hidden="true" />
            <span>{APP_CONFIG.name}</span>
          </button>

          <div className="header-account">
            <div className="profile-display">
              <CircleUserRound
                size={24}
                aria-hidden="true"
              />
              <span>{player.displayName}</span>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="demo-notice">
          Development preview · Gameplay not yet connected
        </div>

        {logoutError && (
          <p className="auth-error" role="alert">
            {logoutError}
          </p>
        )}

        {renderPage(player)}
      </main>

      <Navigation
        activePage={activePage}
        onNavigate={navigate}
      />
    </div>
  );
}
