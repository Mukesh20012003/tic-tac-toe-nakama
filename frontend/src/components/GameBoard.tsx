interface GameBoardProps {
  board: number[];
  myMark: number;
  currentMark: number;
  myUsername: string;
  opponentUsername: string;
  marks: { [userId: string]: number };
  myUserId: string;
  timedMode: boolean;
  timeRemaining: number;
  gameStatus: string;
  winnerPositions: number[] | null;
  onCellClick: (position: number) => void;
}

export default function GameBoard({
  board,
  myMark,
  currentMark,
  myUsername,
  opponentUsername,
  myUserId,
  marks,
  timedMode,
  timeRemaining,
  gameStatus,
  winnerPositions,
  onCellClick,
}: GameBoardProps) {
  const isMyTurn = myMark === currentMark;
  const markSymbol = (mark: number) => (mark === 1 ? "✕" : "◯");

  return (
    <div className="game-container">
      {/* Header */}
      <div className="game-header">
        <div className={`player-info ${isMyTurn ? "active" : ""}`}>
          <span className={`player-mark ${myMark === 1 ? "x" : "o"}`}>
            {markSymbol(myMark)}
          </span>
          <span className="player-name">{myUsername}</span>
          <span className="player-label">(you)</span>
        </div>

        <div className="turn-indicator">
          <span className="turn-text">
            {isMyTurn ? "Your Turn" : "Opponent's Turn"}
          </span>
          <span className={`turn-mark ${currentMark === 1 ? "x" : "o"}`}>
            {markSymbol(currentMark)}
          </span>
          {timedMode && (
            <span
              className={`timer-display ${timeRemaining <= 10 ? "warning" : "normal"}`}
            >
              {timeRemaining}s
            </span>
          )}
        </div>

        <div className={`player-info ${!isMyTurn ? "active" : ""}`}>
          <span className={`player-mark ${myMark === 1 ? "o" : "x"}`}>
            {markSymbol(myMark === 1 ? 2 : 1)}
          </span>
          <span className="player-name">{opponentUsername}</span>
          <span className="player-label">(opp)</span>
        </div>
      </div>

      {/* Board */}
      <div className="board">
        {board.map((cell, index) => {
          const isWinCell = winnerPositions ? winnerPositions.includes(index) : false;
          const isTaken = cell !== 0;
          const canClick = !isTaken && isMyTurn && !winnerPositions;

          return (
            <div
              key={index}
              className={`cell ${cell === 1 ? "x" : cell === 2 ? "o" : ""} ${isTaken ? "taken" : ""} ${isWinCell ? "win" : ""} ${!canClick ? "disabled" : ""}`}
              onClick={() => canClick && onCellClick(index)}
            >
              {cell === 1 ? "✕" : cell === 2 ? "◯" : ""}
            </div>
          );
        })}
      </div>

      {/* Status */}
      <div className="game-status">{gameStatus}</div>
    </div>
  );
}