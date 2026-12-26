
import { useState } from "react";
import type { FormEvent } from "react";

import {
  Armchair,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import { APP_CONFIG } from "../core/config";
import { LOGIN_ACCOUNTS } from "../core/loginAccounts";

import "../styles/auth.css";

interface LoginPageProps {
  onLogin: (
    email: string,
    password: string
  ) => Promise<void>;
}

export default function LoginPage({
  onLogin,
}: LoginPageProps) {
  const [selectedAccount, setSelectedAccount] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting) return;

    const account = LOGIN_ACCOUNTS.find(
      (item) => item.key === selectedAccount
    );

    if (!account || !password) {
      setError("Name and password pleeeeeeeeeeease");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onLogin(account.email, password);
      setPassword("");
    } catch {
      setError(
        "Unable to sign in. IMPOSTER!!!!!! Please check your password and connection, then try again. Or probably just text Elijah."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-container">
        <header className="auth-heading">
          <div className="auth-logo">
            <Armchair size={38} aria-hidden="true" />
          </div>

          <h1>{APP_CONFIG.name}</h1>
          <p>{APP_CONFIG.description}</p>
        </header>

        <form
          className="auth-card"
          onSubmit={handleSubmit}
        >
          <fieldset
            className="account-fieldset"
            disabled={submitting}
          >
            <legend>Who's playing?</legend>

            <div className="account-list">
              {LOGIN_ACCOUNTS.map((account) => (
                <label
                  key={account.key}
                  className={`account-option ${
                    selectedAccount === account.key
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="account"
                    value={account.key}
                    checked={
                      selectedAccount === account.key
                    }
                    onChange={() => {
                      setSelectedAccount(account.key);
                      setPassword("");
                      setError(null);
                    }}
                    required
                  />

                  <span className="account-avatar">
                    {account.displayName.charAt(0)}
                  </span>

                  <span className="account-name">
                    {account.displayName}
                  </span>

                  {selectedAccount === account.key && (
                    <CheckCircle2
                      size={21}
                      aria-hidden="true"
                    />
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="password-field">
            <label htmlFor="login-password">
              Password
            </label>

            <div className="password-input-wrapper">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                autoComplete="current-password"
                placeholder="Enter your password"
                disabled={submitting}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
              >
                {showPassword ? (
                  <EyeOff size={21} />
                ) : (
                  <Eye size={21} />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={
              submitting ||
              !selectedAccount ||
              !password
            }
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={20}
                  className="spinner"
                />
                Signing in...
              </>
            ) : (
              "Enter The Common Room...IF YOU DARE"
            )}
          </button>
        </form>

        <footer className="auth-footer">
          Here we gooooooo
        </footer>
      </div>
    </main>
  );
}
