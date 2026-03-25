
const OpCode = {
  START: 1,
  UPDATE: 2,
  DONE: 3,
  MOVE: 4,
  REJECTED: 5,
  OPPONENT_LEFT: 6,
  TIMER_UPDATE: 7,
};


type Mark = 0 | 1 | 2; 

interface GameState {
  board: Mark[];
  marks: { [userId: string]: Mark };
  playerUsernames: { [userId: string]: string };
  mark: Mark; 
  deadline: number; 
  winner: Mark;
  winnerPositions: number[] | null;
  playing: boolean;
  rematchCount: number;
  moveCount: number;
  presences: { [userId: string]: nkruntime.Presence };
  nextGameRoomId: string;
  timedMode: boolean;
  turnTimeLimit: number; 
}

interface MoveMessage {
  position: number;
}


const MATCH_NAME = "tic_tac_toe";
const TICK_RATE = 5; 
const TURN_TIME_LIMIT = 30; 
const LEADERBOARD_ID = "ttt_wins_leaderboard";
const WIN_SCORE = 200;
const LOSS_SCORE = -100;
const DRAW_SCORE = 50;
const WINNING_POSITIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], 
  [0, 3, 6], [1, 4, 7], [2, 5, 8], 
  [0, 4, 8], [2, 4, 6],            
];


function createInitialState(timedMode: boolean): GameState {
  return {
    board: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    marks: {},
    playerUsernames: {},
    mark: 1,
    deadline: 0,
    winner: 0,
    winnerPositions: null,
    playing: false,
    rematchCount: 0,
    moveCount: 0,
    presences: {},
    nextGameRoomId: "",
    timedMode: timedMode,
    turnTimeLimit: TURN_TIME_LIMIT,
  };
}

function checkWinner(board: Mark[]): [Mark, number[] | null] {
  for (const pos of WINNING_POSITIONS) {
    if (board[pos[0]] !== 0 && board[pos[0]] === board[pos[1]] && board[pos[1]] === board[pos[2]]) {
      return [board[pos[0]] as Mark, pos];
    }
  }
  return [0, null];
}

function isBoardFull(board: Mark[]): boolean {
  return board.every(cell => cell !== 0);
}

function getPlayerByMark(state: GameState, mark: Mark): string | null {
  for (const userId in state.marks) {
    if (state.marks[userId] === mark) return userId;
  }
  return null;
}

function connectedPlayers(state: GameState): number {
  return Object.keys(state.presences).length;
}


const matchInit: nkruntime.MatchInitFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  params: { [key: string]: string }
): { state: GameState; tickRate: number; label: string } {
  logger.info("Match created");

  const timedMode = params && params["timed"] === "true";
  const state = createInitialState(timedMode);
  const label = JSON.stringify({ open: 1, timed: timedMode ? 1 : 0 });

  return {
    state: state,
    tickRate: TICK_RATE,
    label: label,
  };
};

const matchJoinAttempt: nkruntime.MatchJoinAttemptFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  presence: nkruntime.Presence,
  metadata: { [key: string]: string }
): { state: GameState; accept: boolean; rejectMessage?: string } | null {

  
  if (connectedPlayers(state) >= 2) {
    return { state: state, accept: false, rejectMessage: "Match is full" };
  }

  
  if (state.presences[presence.userId]) {
    return { state: state, accept: false, rejectMessage: "Already in match" };
  }

  logger.info("Player joining: " + presence.username);
  return { state: state, accept: true };
};

const matchJoin: nkruntime.MatchJoinFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  presences: nkruntime.Presence[]
): { state: GameState } | null {

  for (const presence of presences) {
    state.presences[presence.userId] = presence;
    state.playerUsernames[presence.userId] = presence.username;

    
    if (Object.keys(state.marks).length === 0) {
      state.marks[presence.userId] = 1;
      logger.info(presence.username + " assigned X (mark 1)");
    } else if (Object.keys(state.marks).length === 1) {
      state.marks[presence.userId] = 2;
      logger.info(presence.username + " assigned O (mark 2)");
    }
  }

  
  if (Object.keys(state.marks).length === 2 && !state.playing) {
    state.playing = true;
    state.mark = 1; 
    state.deadline = Math.floor(Date.now() / 1000) + state.turnTimeLimit;

    
    const startMsg = JSON.stringify({
      board: state.board,
      marks: state.marks,
      mark: state.mark,
      deadline: state.deadline,
      playerUsernames: state.playerUsernames,
      timedMode: state.timedMode,
    });

    dispatcher.broadcastMessage(OpCode.START, startMsg, null, null, true);
    logger.info("Game started!");

    
    const label = JSON.stringify({ open: 0, timed: state.timedMode ? 1 : 0 });
    dispatcher.matchLabelUpdate(label);
  }

  return { state: state };
};

const matchLeave: nkruntime.MatchLeaveFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  presences: nkruntime.Presence[]
): { state: GameState } | null {

  for (const presence of presences) {
    logger.info("Player left: " + presence.username);
    delete state.presences[presence.userId];

    
    if (state.playing) {
      state.playing = false;
      
      const leavingMark = state.marks[presence.userId];
      state.winner = leavingMark === 1 ? 2 : 1;

      const doneMsg = JSON.stringify({
        board: state.board,
        winner: state.winner,
        winnerPositions: null,
        reason: "opponent_left",
      });

      dispatcher.broadcastMessage(OpCode.OPPONENT_LEFT, doneMsg, null, null, true);

      
      const winnerId = getPlayerByMark(state, state.winner);
      const loserId = presence.userId;

      if (winnerId) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, winnerId, state.playerUsernames[winnerId], WIN_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Failed to write winner leaderboard: " + JSON.stringify(e));
        }
      }
      try {
        nk.leaderboardRecordWrite(LEADERBOARD_ID, loserId, state.playerUsernames[loserId], LOSS_SCORE, 0, undefined, "incr");
      } catch (e) {
        logger.error("Failed to write loser leaderboard: " + JSON.stringify(e));
      }
    }
  }

  
  if (connectedPlayers(state) === 0) {
    return null;
  }

  return { state: state };
};

const matchLoop: nkruntime.MatchLoopFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  messages: nkruntime.MatchMessage[]
): { state: GameState } | null {

  
  if (connectedPlayers(state) === 0) {
    return null;
  }

  
  if (state.playing && state.timedMode) {
    const now = Math.floor(Date.now() / 1000);
    const remaining = state.deadline - now;

    
    if (tick % TICK_RATE === 0) {
      const timerMsg = JSON.stringify({ remaining: remaining });
      dispatcher.broadcastMessage(OpCode.TIMER_UPDATE, timerMsg, null, null, false);
    }

    if (now > state.deadline) {
      
      state.winner = state.mark === 1 ? 2 : 1;
      state.playing = false;

      const doneMsg = JSON.stringify({
        board: state.board,
        winner: state.winner,
        winnerPositions: null,
        reason: "timeout",
      });

      dispatcher.broadcastMessage(OpCode.DONE, doneMsg, null, null, true);

     
      const winnerId = getPlayerByMark(state, state.winner);
      const loserId = getPlayerByMark(state, state.mark);

      if (winnerId) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, winnerId, state.playerUsernames[winnerId], WIN_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Leaderboard error: " + JSON.stringify(e));
        }
      }
      if (loserId) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, loserId, state.playerUsernames[loserId], LOSS_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Leaderboard error: " + JSON.stringify(e));
        }
      }

      return { state: state };
    }
  }

  
  for (const message of messages) {
    if (message.opCode !== OpCode.MOVE) {
      logger.warn("Unknown opcode: " + message.opCode);
      continue;
    }

    
    if (!state.playing) {
      dispatcher.broadcastMessage(OpCode.REJECTED, JSON.stringify({ reason: "Game not in progress" }), [message.sender], null, true);
      continue;
    }

    
    let moveData: MoveMessage;
    try {
      moveData = JSON.parse(message.data);
    } catch (e) {
      dispatcher.broadcastMessage(OpCode.REJECTED, JSON.stringify({ reason: "Invalid data" }), [message.sender], null, true);
      continue;
    }

    const position = moveData.position;

    
    const playerMark = state.marks[message.sender.userId];
    if (playerMark !== state.mark) {
      dispatcher.broadcastMessage(OpCode.REJECTED, JSON.stringify({ reason: "Not your turn" }), [message.sender], null, true);
      logger.warn("Player " + message.sender.username + " tried to move out of turn");
      continue;
    }

    
    if (position === undefined || position === null || position < 0 || position > 8) {
      dispatcher.broadcastMessage(OpCode.REJECTED, JSON.stringify({ reason: "Invalid position" }), [message.sender], null, true);
      logger.warn("Invalid position: " + position);
      continue;
    }

    
    if (state.board[position] !== 0) {
      dispatcher.broadcastMessage(OpCode.REJECTED, JSON.stringify({ reason: "Position already taken" }), [message.sender], null, true);
      logger.warn("Position " + position + " already taken");
      continue;
    }

    
    state.board[position] = playerMark;
    state.moveCount++;

    logger.info(message.sender.username + " placed " + (playerMark === 1 ? "X" : "O") + " at position " + position);

    
    const [winner, winPositions] = checkWinner(state.board);

    if (winner !== 0) {
      
      state.winner = winner;
      state.winnerPositions = winPositions;
      state.playing = false;

      const doneMsg = JSON.stringify({
        board: state.board,
        winner: state.winner,
        winnerPositions: state.winnerPositions,
        reason: "win",
      });

      dispatcher.broadcastMessage(OpCode.DONE, doneMsg, null, null, true);

      const winnerId = getPlayerByMark(state, winner);
      const loserId = getPlayerByMark(state, winner === 1 ? 2 : 1);

      if (winnerId) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, winnerId, state.playerUsernames[winnerId], WIN_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Leaderboard error: " + JSON.stringify(e));
        }
      }
      if (loserId) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, loserId, state.playerUsernames[loserId], LOSS_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Leaderboard error: " + JSON.stringify(e));
        }
      }

      logger.info("Winner: " + (winner === 1 ? "X" : "O") + "!");

    } else if (isBoardFull(state.board)) {
      
      state.playing = false;

      const doneMsg = JSON.stringify({
        board: state.board,
        winner: 0,
        winnerPositions: null,
        reason: "draw",
      });

      dispatcher.broadcastMessage(OpCode.DONE, doneMsg, null, null, true);

      
      for (const userId in state.marks) {
        try {
          nk.leaderboardRecordWrite(LEADERBOARD_ID, userId, state.playerUsernames[userId], DRAW_SCORE, 0, undefined, "incr");
        } catch (e) {
          logger.error("Leaderboard error: " + JSON.stringify(e));
        }
      }

      logger.info("Game ended in draw!");

    } else {
      
      state.mark = state.mark === 1 ? 2 : 1;
      state.deadline = Math.floor(Date.now() / 1000) + state.turnTimeLimit;

      const updateMsg = JSON.stringify({
        board: state.board,
        mark: state.mark,
        deadline: state.deadline,
        lastMove: { position: position, mark: playerMark },
      });

      dispatcher.broadcastMessage(OpCode.UPDATE, updateMsg, null, null, true);
    }
  }

  return { state: state };
};

const matchTerminate: nkruntime.MatchTerminateFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  graceSeconds: number
): { state: GameState } | null {
  logger.info("Match terminated");
  return { state: state };
};

const matchSignal: nkruntime.MatchSignalFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: GameState,
  data: string
): { state: GameState; data?: string } | null {
  return { state: state, data: "signal received: " + data };
};


function rpcFindMatch(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  logger.info("FindMatch RPC called by " + ctx.userId);

  let timedMode = false;
  if (payload) {
    try {
      const data = JSON.parse(payload);
      timedMode = data.timed === true;
    } catch (e) {
      
    }
  }

  
  const matches = nk.matchList(10, true, null, 0, 1, '{"open": 1, "timed": ' + (timedMode ? 1 : 0) + '}');

  if (matches && matches.length > 0) {
    
    logger.info("Found existing match: " + matches[0].matchId);
    return JSON.stringify({ matchId: matches[0].matchId });
  }

  
  const matchId = nk.matchCreate(MATCH_NAME, { timed: timedMode ? "true" : "false" });
  logger.info("Created new match: " + matchId);
  return JSON.stringify({ matchId: matchId });
}

function rpcGetLeaderboard(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  logger.info("GetLeaderboard RPC called");

  try {
    const records = nk.leaderboardRecordsList(LEADERBOARD_ID, [], 20, undefined, 0);
    return JSON.stringify({
      records: records.records || [],
      ownerRecords: records.ownerRecords || [],
    });
  } catch (e) {
    logger.error("Failed to get leaderboard: " + JSON.stringify(e));
    return JSON.stringify({ records: [], ownerRecords: [] });
  }
}

function rpcGetPlayerStats(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  if (!ctx.userId) {
    return JSON.stringify({ error: "Not authenticated" });
  }

  try {
    const records = nk.leaderboardRecordsList(LEADERBOARD_ID, [ctx.userId], 1, undefined, 0);
    if (records.ownerRecords && records.ownerRecords.length > 0) {
      return JSON.stringify({ record: records.ownerRecords[0] });
    }
    return JSON.stringify({ record: null });
  } catch (e) {
    logger.error("Failed to get player stats: " + JSON.stringify(e));
    return JSON.stringify({ record: null });
  }
}


function InitModule(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  initializer: nkruntime.Initializer
) {
  logger.info("Tic-Tac-Toe module loading...");

  
  try {
    nk.leaderboardCreate(LEADERBOARD_ID, false, "desc", "incr", undefined, { title: "Tic-Tac-Toe Rankings" });
    logger.info("Leaderboard created/exists");
  } catch (e) {
    logger.error("Leaderboard creation error: " + JSON.stringify(e));
  }

  
  initializer.registerMatch(MATCH_NAME, {
    matchInit: matchInit,
    matchJoinAttempt: matchJoinAttempt,
    matchJoin: matchJoin,
    matchLeave: matchLeave,
    matchLoop: matchLoop,
    matchTerminate: matchTerminate,
    matchSignal: matchSignal,
  });
  logger.info("Match handler registered: " + MATCH_NAME);

  
  initializer.registerRpc("find_match", rpcFindMatch);
  initializer.registerRpc("get_leaderboard", rpcGetLeaderboard);
  initializer.registerRpc("get_player_stats", rpcGetPlayerStats);
  logger.info("RPCs registered");

  logger.info("Tic-Tac-Toe module loaded successfully!");
}