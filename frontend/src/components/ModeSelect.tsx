interface ModeSelectProps {
  username: string;
  onSelectMode: (timed: boolean) => void;
  onShowLeaderboard: () => void;
}

export default function ModeSelect({ username, onSelectMode, onShowLeaderboard }: ModeSelectProps) {
  return (
    <div className="mode-container">
      <div className="mode-title">Welcome, {username}!</div>
      <div className="mode-subtitle">Choose a game mode</div>

      <button className="mode-btn" onClick={() => onSelectMode(false)}>
        <span className="mode-btn-title"> Classic Mode</span>
        <span className="mode-btn-desc">No time limit — play at your pace</span>
      </button>

      <button className="mode-btn" onClick={() => onSelectMode(true)}>
        <span className="mode-btn-title"> Timed Mode</span>
        <span className="mode-btn-desc">30 seconds per turn — fast & intense</span>
      </button>

      <button className="mode-leaderboard-btn" onClick={onShowLeaderboard}>
         View Leaderboard
      </button>
    </div>
  );
}