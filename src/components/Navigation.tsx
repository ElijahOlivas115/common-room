
import {
  House,
  Gamepad2,
  Trophy,
  Users,
} from "lucide-react";

import type { PageId } from "../core/types";

interface NavigationProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "scores", label: "Scores", icon: Trophy },
  { id: "family", label: "Family", icon: Users },
] as const;

export default function Navigation({
  activePage,
  onNavigate,
}: NavigationProps) {
  return (
    <nav className="navigation" aria-label="Main navigation">
      <div className="navigation-inner">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${
              activePage === id ? "active" : ""
            }`}
            aria-current={activePage === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon size={23} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
