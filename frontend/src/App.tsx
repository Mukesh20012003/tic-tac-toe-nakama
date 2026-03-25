import { useState, useEffect, useCallback } from "react";
import LoginScreen from "./components/LoginScreen";
import ModeSelect from "./components/ModeSelect";
import Matchmaking from "./components/Matchmaking";
import GameBoard from "./components/GameBoard";
import ResultScreen from "./components/ResultScreen";
import Leaderboard from "./components/Leaderboard";
import nakamaService, { OpCode } from "./services/nakama";
import type {
  GameStartData,
  GameUpdateData,
  GameDoneData,
  TimerData,
  LeaderboardRecord,
} from "./services/nakama";

type Screen = "login" | "mode_select" | "matchmaking" | "game" | "result" | "leaderboard";

function App() {
  
  const [screen, setScreen] = useState<Screen>("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  
  const [displayName, setDisplayName] = useState("");

  
  const [board, setBoard] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const [myMark, setMyMark] = useState<number>(0);
  const [currentMark, setCurrentMark] = useState<number>(1);
  const [marks, setMarks] = useState<{ [userId: string]: number }>({});
  const [playerUsernames, setPlayerUsernames] = useState<{ [userId: string]: string }>({});
  const [timedMode, setTimedMode] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [gameStatus, setGameStatus] = useState("");
  const [winnerPositions, setWinnerPositions] = useState<number[] | null>(null);

  
  const [winner, setWinner] = useState(0);
  const [resultReason, setResultReason] = useState("");
  const [leaderboardRecords, setLeaderboardRecords] = useState<LeaderboardRecord[]>([]);

  
  const handleMatchData = useCallback((opCode: number, data: any) => {
    switch (opCode) {
      case OpCode.START: {
        const startData = data as GameStartData;
        setBoard(startData.board);
        setMarks(startData.marks);
        setCurrentMark(startData.mark);
        setPlayerUsernames(startData.playerUsernames);
        setTimedMode(startData.timedMode);
        setMyMark(startData.marks[nakamaService.getUserId()]);
        setWinnerPositions(null);
        setGameStatus("");

        if (startData.timedMode) {
          const remaining = startData.deadline - Math.floor(Date.now() / 1000);
          setTimeRemaining(Math.max(0, remaining));
        }

        setScreen("game");
        break;
      }

      case OpCode.UPDATE: {
        const updateData = data as GameUpdateData;
        setBoard(updateData.board);
        setCurrentMark(updateData.mark);

        if (timedMode) {
          const remaining = updateData.deadline - Math.floor(Date.now() / 1000);
          setTimeRemaining(Math.max(0, remaining));
        }

        setGameStatus("");
        break;
      }

      case OpCode.DONE: {
        const doneData = data as GameDoneData;
        setBoard(doneData.board);
        setWinner(doneData.winner);
        setWinnerPositions(doneData.winnerPositions);
        setResultReason(doneData.reason);

        
        setTimeout(async () => {
          try {
            const lb = await nakamaService.getLeaderboard();
            setLeaderboardRecords(lb.records || []);
          } catch (e) {
            console.error("Failed to load leaderboard:", e);
          }
          setScreen("result");
        }, 1500);
        break;
      }

      case OpCode.OPPONENT_LEFT: {
        const leftData = data as GameDoneData;
        setBoard(leftData.board);
        setWinner(leftData.winner);
        setResultReason("opponent_left");

        setTimeout(async () => {
          try {
            const lb = await nakamaService.getLeaderboard();
            setLeaderboardRecords(lb.records || []);
          } catch (e) {
            console.error("Failed to load leaderboard:", e);
          }
          setScreen("result");
        }, 1000);
        break;
      }

      case OpCode.TIMER_UPDATE: {
        const timerData = data as TimerData;
        setTimeRemaining(Math.max(0, timerData.remaining));
        break;
      }

      case OpCode.REJECTED: {
        setGameStatus("⚠️ " + (data.reason || "Move rejected"));
        setTimeout(() => setGameStatus(""), 2000);
        break;
      }
    }
  }, [timedMode]);

  
  useEffect(() => {
    nakamaService.onMatchData = handleMatchData;

    nakamaService.onDisconnect = () => {
      setError("Disconnected from server");
      setScreen("login");
    };

    return () => {
      nakamaService.onMatchData = null;
      nakamaService.onDisconnect = null;
    };
  }, [handleMatchData]);

  
  const handleLogin = async (nickname: string) => {
    setLoading(true);
    setError(null);

    try {
      await nakamaService.authenticate(nickname);
      await nakamaService.connect();
      setDisplayName(nickname);
      setScreen("mode_select");
    } catch (e: any) {
      setError("Failed to connect: " + (e.message || "Unknown error"));
      console.error("Login error:", e);
    } finally {
      setLoading(false);
    }
  };

  
  const handleSelectMode = async (timed: boolean) => {
    setTimedMode(timed);
    setScreen("matchmaking");

    try {
      await nakamaService.findMatch(timed);
      
    } catch (e: any) {
      setError("Failed to find match: " + (e.message || "Unknown error"));
      setScreen("mode_select");
    }
  };

  
  const handleCancelMatchmaking = async () => {
    try {
      await nakamaService.leaveMatch();
    } catch (e) {
      console.error("Error leaving match:", e);
    }
    setScreen("mode_select");
  };

  
  const handleCellClick = (position: number) => {
    nakamaService.sendMove(position);
  };

  
  const handlePlayAgain = async () => {
    try {
      await nakamaService.leaveMatch();
    } catch (e) {
      
    }

    
    setBoard([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    setMyMark(0);
    setCurrentMark(1);
    setWinner(0);
    setWinnerPositions(null);
    setGameStatus("");
    setTimeRemaining(30);

    setScreen("matchmaking");
    try {
      await nakamaService.findMatch(timedMode);
    } catch (e: any) {
      setError("Failed to find match: " + (e.message || "Unknown error"));
      setScreen("mode_select");
    }
  };

  
  const handleMainMenu = async () => {
    try {
      await nakamaService.leaveMatch();
    } catch (e) {
      
    }

    setBoard([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    setMyMark(0);
    setCurrentMark(1);
    setWinner(0);
    setWinnerPositions(null);
    setGameStatus("");
    setTimeRemaining(30);

    setScreen("mode_select");
  };

  
  const getOpponentUsername = (): string => {
    for (const userId in playerUsernames) {
      if (userId !== nakamaService.getUserId()) {
        return playerUsernames[userId];
      }
    }
    return "Opponent";
  };

  
  return (
    <>
      {screen === "login" && (
        <LoginScreen onLogin={handleLogin} loading={loading} error={error} />
      )}

      {screen === "mode_select" && (
        <ModeSelect
          username={displayName}
          onSelectMode={handleSelectMode}
          onShowLeaderboard={() => setScreen("leaderboard")}
        />
      )}

      {screen === "matchmaking" && (
        <Matchmaking timedMode={timedMode} onCancel={handleCancelMatchmaking} />
      )}

      {screen === "game" && (
        <GameBoard
          board={board}
          myMark={myMark}
          currentMark={currentMark}
          myUsername={displayName}
          opponentUsername={getOpponentUsername()}
          marks={marks}
          myUserId={nakamaService.getUserId()}
          timedMode={timedMode}
          timeRemaining={timeRemaining}
          gameStatus={gameStatus}
          winnerPositions={winnerPositions}
          onCellClick={handleCellClick}
        />
      )}

      {screen === "result" && (
        <ResultScreen
          winner={winner}
          myMark={myMark}
          reason={resultReason}
          leaderboard={leaderboardRecords}
          myUserId={nakamaService.getUserId()}
          onPlayAgain={handlePlayAgain}
          onMainMenu={handleMainMenu}
        />
      )}

      {screen === "leaderboard" && (
        <Leaderboard onBack={() => setScreen("mode_select")} />
      )}
    </>
  );
}

export default App;