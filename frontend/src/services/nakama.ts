import { Client, Session, Socket } from "@heroiclabs/nakama-js";

const isProduction = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
const NAKAMA_HOST = isProduction ? "YOUR_SERVER_IP" : "127.0.0.1";
const NAKAMA_PORT = isProduction ? "7350" : "7350";
const NAKAMA_USE_SSL = false;
const NAKAMA_SERVER_KEY = "defaultkey";

export const OpCode = {
  START: 1,
  UPDATE: 2,
  DONE: 3,
  MOVE: 4,
  REJECTED: 5,
  OPPONENT_LEFT: 6,
  TIMER_UPDATE: 7,
};

export interface GameStartData {
  board: number[];
  marks: { [userId: string]: number };
  mark: number;
  deadline: number;
  playerUsernames: { [userId: string]: string };
  timedMode: boolean;
}

export interface GameUpdateData {
  board: number[];
  mark: number;
  deadline: number;
  lastMove: { position: number; mark: number };
}

export interface GameDoneData {
  board: number[];
  winner: number;
  winnerPositions: number[] | null;
  reason: string;
}

export interface TimerData {
  remaining: number;
}

export interface LeaderboardRecord {
  ownerId: string;
  username: string;
  score: number;
  rank: number;
  numScore: number;
}

export interface LeaderboardData {
  records: LeaderboardRecord[];
  ownerRecords: LeaderboardRecord[];
}

class NakamaService {
  private client: Client;
  private session: Session | null = null;
  private socket: Socket | null = null;
  private currentMatchId: string | null = null;

  public onMatchData: ((opCode: number, data: any) => void) | null = null;
  public onMatchPresence: ((joins: any[], leaves: any[]) => void) | null = null;
  public onDisconnect: (() => void) | null = null;
  public onError: ((error: string) => void) | null = null;

  constructor() {
    this.client = new Client(NAKAMA_SERVER_KEY, NAKAMA_HOST, NAKAMA_PORT, NAKAMA_USE_SSL);
  }

  async authenticate(nickname: string): Promise<Session> {
    let deviceId = localStorage.getItem("ttt_device_id");
    if (!deviceId) {
      deviceId = crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem("ttt_device_id", deviceId);
    }

    try {
      this.session = await this.client.authenticateDevice(deviceId, true, nickname);
      await this.client.updateAccount(this.session, {
        display_name: nickname,
        username: nickname.toLowerCase().replace(/[^a-z0-9_]/g, "_") + "_" + deviceId.substring(0, 4),
      });
      return this.session;
    } catch (error: any) {
      const uniqueName = nickname.toLowerCase().replace(/[^a-z0-9_]/g, "_") + "_" + Math.random().toString(36).substring(2, 6);
      this.session = await this.client.authenticateDevice(deviceId, true, uniqueName);
      await this.client.updateAccount(this.session, { display_name: nickname });
      return this.session;
    }
  }

  async connect(): Promise<void> {
    if (!this.session) throw new Error("Not authenticated");

    this.socket = this.client.createSocket(NAKAMA_USE_SSL, false);

    this.socket.ondisconnect = () => {
      console.log("Disconnected from server");
      if (this.onDisconnect) this.onDisconnect();
    };

    this.socket.onmatchdata = (matchData: any) => {
      console.log("RAW match data received:", matchData);

      const opCode = matchData.op_code ?? matchData.opCode ?? 0;

      let parsed: any = {};
      try {
        const rawData = matchData.data;
        if (rawData) {
          if (typeof rawData === "string") {
            
            try {
              parsed = JSON.parse(rawData);
            } catch {
              
              try {
                const decoded = atob(rawData);
                parsed = JSON.parse(decoded);
              } catch {
                console.warn("Could not parse data as JSON or base64:", rawData);
              }
            }
          } else if (rawData instanceof Uint8Array) {
            const str = new TextDecoder().decode(rawData);
            parsed = JSON.parse(str);
          } else if (typeof rawData === "object") {
            parsed = rawData;
          }
        }
      } catch (e) {
        console.error("Failed to parse match data:", e);
      }

      console.log("Parsed match data - opCode:", opCode, "data:", parsed);

      if (this.onMatchData) {
        this.onMatchData(opCode, parsed);
      }
    };

    this.socket.onmatchpresence = (event: any) => {
      console.log("Match presence event:", event);
      if (this.onMatchPresence) {
        this.onMatchPresence(event.joins || [], event.leaves || []);
      }
    };

    await this.socket.connect(this.session, true);
    console.log("Connected to Nakama");
  }

  async findMatch(timedMode: boolean = false): Promise<string> {
    if (!this.session || !this.socket) throw new Error("Not connected");

    const response = await this.client.rpc(this.session, "find_match", { timed: timedMode });

    console.log("findMatch RPC response:", response);

    let result: any;
    const payload = response.payload;
    if (typeof payload === "string") {
      result = JSON.parse(payload);
    } else if (payload && typeof payload === "object") {
      result = payload;
    } else {
      result = {};
    }

    console.log("findMatch result:", result);

    const matchId = result.matchId || result.match_id;
    if (!matchId) throw new Error("No match ID returned");

    const match = await this.socket.joinMatch(matchId);
    this.currentMatchId = (match as any).match_id || (match as any).matchId;
    console.log("Joined match:", this.currentMatchId);

    return this.currentMatchId!;
  }

  sendMove(position: number): void {
    if (!this.socket || !this.currentMatchId) {
      console.error("Cannot send move: not in a match");
      return;
    }

    console.log("Sending move:", position, "to match:", this.currentMatchId);

    this.socket.sendMatchState(
      this.currentMatchId,
      OpCode.MOVE,
      JSON.stringify({ position: position })
    );
  }

  async leaveMatch(): Promise<void> {
    if (this.socket && this.currentMatchId) {
      try {
        await this.socket.leaveMatch(this.currentMatchId);
      } catch (e) {
        console.error("Error leaving match:", e);
      }
      this.currentMatchId = null;
    }
  }

  async getLeaderboard(): Promise<LeaderboardData> {
    if (!this.session) throw new Error("Not authenticated");

    const response = await this.client.rpc(this.session, "get_leaderboard", {});

    const payload = response.payload;
    let result: any;
    if (typeof payload === "string") {
      result = JSON.parse(payload);
    } else if (payload && typeof payload === "object") {
      result = payload;
    } else {
      result = { records: [], ownerRecords: [] };
    }

    return result;
  }

  getUserId(): string {
    return this.session?.user_id || "";
  }

  getUsername(): string {
    return this.session?.username || "";
  }

  isConnected(): boolean {
    return this.socket !== null && this.session !== null;
  }

  getCurrentMatchId(): string | null {
    return this.currentMatchId;
  }

  async disconnect(): Promise<void> {
    if (this.currentMatchId) {
      await this.leaveMatch();
    }
    if (this.socket) {
      this.socket.disconnect(true);
      this.socket = null;
    }
  }
}

const nakamaService = new NakamaService();
export default nakamaService;