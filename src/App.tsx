
import { useState } from "react";

import {
  Armchair,
  CircleUserRound,
  ArrowLeft,
  LogOut,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import Navigation from "./components/Navigation";

import HomePage from "./pages/HomePage";
import GamesPage from "./pages/GamesPage";
import ScoresPage from "./pages/ScoresPage";
import FamilyPage from "./pages/FamilyPage";
import LoginPage from "./pages/LoginPage";
import GamePreviewPage from "./pages/GamePreviewPage";

import { APP_CONFIG } from "./core/config";

import {
  getGameById,
} from "./core/gameRegistry";

import {
  getPuzzleDate,
} from "./core/gameCalendar";

import { useAuth } from "./hooks/useAuth";

import {
  useFamilyStatistics,
} from "./hooks/useFamilyStatistics";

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

  const [selectedPuzzleDate, setSelectedPuzzleDate] =
    useState(() => getPuzzleDate());

  const [logoutError, setLogoutError] =
    useState<string | null>(null);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [statisticsRefresh, setStatisticsRefresh] =
    useState(0);

  const statistics = useFamilyStatistics(
    auth.player?.id ?? null,
    getPuzzleDate(),
    statisticsRefresh
  );

  function refreshStatistics() {
    setStatisticsRefresh(
      (previous) => previous + 1
    );
  }

  function navigate(page: PageId) {
    if (page === activePage && page === "games") {
      setActiveGame(null);
      setSelectedPuzzleDate(getPuzzleDate());
    }

    setActivePage(page);

    refreshStatistics();

    window.scrollTo(0, 0);
  }

  function selectGame(gameId: string) {
    const game = getGameById(gameId);

    if (game?.available) {
      setActiveGame(gameId);
      setSelectedPuzzleDate(getPuzzleDate());
      setActivePage("games");

      window.scrollTo(0, 0);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);

    try {
      await auth.logout();

      setActiveGame(null);
      setSelectedPuzzleDate(getPuzzleDate());

      navigate("home");

    } catch {
      setLogoutError(
        "Unable to sign out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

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

          <h2>
            Entering Narni--I mean the Common Room...
          </h2>
        </div>
      </main>
    );
  }

  if (!auth.session) {
    return (
      <LoginPage onLogin={auth.login} />
    );
  }

  if (!auth.player) {
    return (
      <main className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <h2>Unable to enter</h2>

            <p
              className="auth-error"
              role="alert"
            >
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
              <p
                className="auth-error"
                role="alert"
              >
                {logoutError}
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  const player = auth.player;

  const selectedGame =
    activePage === "games" && activeGame
      ? getGameById(activeGame)
      : undefined;

  const stats: PlayerStats[] =
    statistics.data?.players ??
    auth.players.map((familyPlayer) => ({
      playerId: familyPlayer.id,
      score: 0,
      wordsFound: 0,
      exclusiveWords: 0,
      pangrams: 0,
    }));

  const familyProgress =
    statistics.data?.familyProgress ?? {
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

          <GamePreviewPage
            key={
              `${currentPlayer.id}:${selectedGame.id}`
            }
            gameId={selectedGame.id}
            selectedDate={selectedPuzzleDate}
            onDateChange={setSelectedPuzzleDate}
          />
        </div>
      );
    }

    if (
      activePage !== "games" &&
      statistics.loading
    ) {
      return (
        <div
          className="gameplay-status"
          role="status"
        >
          <LoaderCircle
            size={28}
            className="spinner"
          />
          <p>Loading family progress...</p>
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
          <GamesPage
            onSelectGame={selectGame}
          />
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

  const showStatisticsToolbar =
    !selectedGame &&
    activePage !== "games";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => navigate("home")}
            aria-label="The Common Room home"
          >
            <Armchair
              size={28}
              aria-hidden="true"
            />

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
              <LogOut
                size={20}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {logoutError && (
          <p
            className="auth-error"
            role="alert"
          >
            {logoutError}
          </p>
        )}

        {showStatisticsToolbar && (
          <div className="statistics-toolbar">
            <span>
              Today's Spelling Tree
            </span>

            <button
              className="statistics-refresh"
              onClick={refreshStatistics}
              disabled={statistics.loading}
              aria-label="Refresh family statistics"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        )}

        {showStatisticsToolbar &&
          statistics.error && (
            <p
              className="auth-error"
              role="alert"
            >
              {statistics.error}
              {" "}
              Displayed statistics are unavailable.
              Please refresh.
            </p>
          )}

        {showStatisticsToolbar &&
          !statistics.loading &&
          !statistics.error &&
          !statistics.data && (
            <p className="statistics-notice">
              Today's puzzle has not been
              published yet.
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
