import { useState, useEffect } from "react";
import nakamaService, { LeaderboardRecord } from "../../srcservices/nakama";

interface LeaderboardProps {
  onBack: () => void;
}

export default function Leaderboard({ onBack }: LeaderboardProps) {
  const [records, setRecords] = useState<LeaderboardRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      const data = await nakamaService.getLeaderboard();
      setRecords(data.records || []);
    } catch (e) {
      console.error("Failed to load leaderboard:", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="result-container">
      <div className="leaderboard" style={{ marginTop: 0 }}>
        <div className="leaderboard-title">🏆 Global Leaderboard</div>

        {loading ? (
          <div className="leaderboard-empty">Loading...</div>
        ) : records.length > 0 ? (
          <>
            <div className="leaderboard-header">
              <span>#</span>
              <span>Player</span>
              <span style={{ textAlign: "center" }}>Games</span>
              <span style={{ textAlign: "right" }}>Score</span>
            </div>
            {records.map((record, i) => (
              <div
                key={record.ownerId}
                className={`leaderboard-row ${record.ownerId === nakamaService.getUserId() ? "highlight" : ""}`}
              >
                <span className="leaderboard-rank">{i + 1}.</span>
                <span className="leaderboard-name">{record.username}</span>
                <span className="leaderboard-score">{record.numScore || 0}</span>
                <span style={{ textAlign: "right", fontWeight: 600 }}>{record.score}</span>
              </div>
            ))}
          </>
        ) : (
          <div className="leaderboard-empty">No records yet. Play a game!</div>
        )}
      </div>

      <button className="result-btn-secondary" onClick={onBack}>
        ← Back
      </button>
    </div>
  );
}