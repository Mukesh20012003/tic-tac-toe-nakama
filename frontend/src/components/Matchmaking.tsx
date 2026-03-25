interface MatchmakingProps {
  timedMode: boolean;
  onCancel: () => void;
}

export default function Matchmaking({ timedMode, onCancel }: MatchmakingProps) {
  return (
    <div className="matchmaking-container">
      <div className="matchmaking-spinner" />
      <div className="matchmaking-title">Finding a random player...</div>
      <div className="matchmaking-subtitle">
        {timedMode ? " Timed Mode" : " Classic Mode"} — It usually takes 25 seconds.
      </div>
      <button className="matchmaking-cancel" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}