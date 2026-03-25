import { LeaderboardRecord } from "../services/nakama";

interface ResultScreenProps {
  winner: number;
  myMark: number;
  reason: string;
  leaderboard: LeaderboardRecord[];
  myUserId: string;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export default function ResultScreen({
  winner,
  myMark,
  reason,
  leaderboard,
  myUserId,
  onPlayAgain,
  onMainMenu,
}: ResultScreenProps) {
  const isDraw = winner === 0;
  const isWin = winner === myMark;

  const getResultTitle = () => {
    if (isDraw) return "DRAW!";
    if (isWin) return "WINNER!";
    return "YOU LOST";
  };

  const getResultClass = () => {
    if (isDraw) return "draw";
    if (isWin) return "win";
    return "lose";
  };

  const getScoreText = () => {
    if (isDraw) return "+50 pts";
    if (isWin) return "+200 pts";
    return "-100 pts";
  };

  const getReasonText = () => {
    switch (reason) {
      case "win": return "";
      case "draw": return "";
      case "timeout": return "Time ran out!";
      case "opponent_left": return "Opponent disconnected";
      default: return "";
    }
  };

  const markSymbol = (mark: number) => (mark === 1 ? "✕" : "◯");

  return (
    <div className="result-container">
      {/* Winner Mark */}
      {!isDraw && (
        <div className={`result-mark ${winner === 1 ? "x" : "o"}`}>
          {markSymbol(winner)}
        </div>
      )}

      {/* Title */}
      <div className={`result-title ${getResultClass()}`}>
        {getResultTitle()}
        <span className="result-score"> {getScoreText()}</span>
      </div>

      {/* Reason */}
      {getReasonText() && <div className="result-reason">{getReasonText()}</div>}

      {/* Leaderboard */}
      <div className="leaderboard">
        <div className="leaderboard-title">🏆 Leaderboard</div>

        {leaderboard.length > 0 ? (
          <>
            <div className="leaderboard-header">
              <span>#</span>
              <span>Player</span>
              <span style={{ textAlign: "center" }}>W/L</span>
              <span style={{ textAlign: "right" }}>Score</span>
            </div>
            {leaderboard.map((record, i) => (
              <div
                key={record.ownerId}
                className={`leaderboard-row ${record.ownerId === myUserId ? "highlight" : ""}`}
              >
                <span className="leaderboard-rank">{i + 1}.</span>
                <span className="leaderboard-name">
                  {record.username}
                  {record.ownerId === myUserId ? " (you)" : ""}
                </span>
                <span className="leaderboard-score">{record.numScore || 0}g</span>
                <span style={{ textAlign: "right", fontWeight: 600 }}>
                  {record.score}
                </span>
              </div>
            ))}
          </>
        ) : (
          <div className="leaderboard-empty">No records yet</div>
        )}
      </div>

      {/* Buttons */}
      <button className="result-btn" onClick={onPlayAgain}>
        Play Again
      </button>
      <button className="result-btn-secondary" onClick={onMainMenu}>
        Main Menu
      </button>
    </div>
  );
}