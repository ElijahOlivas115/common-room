
import { useState } from "react";
import {
  Armchair,
  CircleUserRound,
  ArrowLeft,
} from "lucide-react";

import Navigation from "./components/Navigation";
import Card from "./components/Card";

import HomePage from "./pages/HomePage";
import GamesPage from "./pages/GamesPage";
import ScoresPage from "./pages/ScoresPage";
import FamilyPage from "./pages/FamilyPage";

import { APP_CONFIG } from "./core/config";
import { getGameById } from "./core/gameRegistry";

import {
  DEMO_PLAYERS,
  DEMO_CURRENT_PLAYER,
  DEMO_STATS,
  DEMO_FAMILY_PROGRESS,
} from "./core/demoData";

import type { PageId } from "./core/types";

import "./App.css";

export default function App() {
  const [activePage, setActivePage] = useState<PageId>("home");
  const [activeGame, setActiveGame] = useState<string | null>(null);

  const player = DEMO_CURRENT_PLAYER;
  const selectedGame = activeGame
    ? getGameById(activeGame)
    : undefined;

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

  function renderPage() {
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
            player={player}
            familyProgress={DEMO_FAMILY_PROGRESS}
            onSelectGame={selectGame}
          />
        );

      case "games":
        return <GamesPage onSelectGame={selectGame} />;

      case "scores":
        return (
          <ScoresPage
            players={DEMO_PLAYERS}
            stats={DEMO_STATS}
            currentPlayerId={player.id}
          />
        );

      case "family":
        return (
          <FamilyPage
            players={DEMO_PLAYERS}
            stats={DEMO_STATS}
            familyProgress={DEMO_FAMILY_PROGRESS}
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

          <div className="profile-display">
            <CircleUserRound size={24} aria-hidden="true" />
            <span>{player.displayName}</span>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="demo-notice">
          Development preview · Demonstration data
        </div>

        {renderPage()}
      </main>

      <Navigation
        activePage={activePage}
        onNavigate={navigate}
      />
    </div>
  );
}
