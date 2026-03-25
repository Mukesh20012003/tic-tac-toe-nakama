import { useState } from "react";

interface LoginScreenProps {
  onLogin: (nickname: string) => void;
  loading: boolean;
  error: string | null;
}

export default function LoginScreen({ onLogin, loading, error }: LoginScreenProps) {
  const [nickname, setNickname] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim().length >= 2) {
      onLogin(nickname.trim());
    }
  };

  return (
    <form className="login-container" onSubmit={handleSubmit}>
      <div className="login-title">🎮 Tic-Tac-Toe</div>
      <div className="login-subtitle">Multiplayer Online</div>

      <div className="login-subtitle" style={{ marginTop: 20 }}>
        Who are you?
      </div>

      <input
        className="login-input"
        type="text"
        placeholder="Nickname"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        maxLength={20}
        autoFocus
        disabled={loading}
      />

      {error && <div className="error-msg">{error}</div>}

      <button
        className="login-btn"
        type="submit"
        disabled={nickname.trim().length < 2 || loading}
      >
        {loading ? "Connecting..." : "Continue"}
      </button>
    </form>
  );
}