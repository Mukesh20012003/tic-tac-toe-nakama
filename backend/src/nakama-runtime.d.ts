declare namespace nkruntime {
  export interface Context {
    env: {[key: string]: string};
    executionMode: string;
    userId?: string;
    username?: string;
    vars?: {[key: string]: string};
    sessionExpiry?: number;
    clientIp?: string;
    clientPort?: string;
    matchId?: string;
    matchNode?: string;
    matchLabel?: string;
    matchTickRate?: number;
  }

  export interface Logger {
    info(format: string, ...args: any[]): void;
    warn(format: string, ...args: any[]): void;
    error(format: string, ...args: any[]): void;
    debug(format: string, ...args: any[]): void;
  }

  export interface Nakama {
    matchCreate(moduleName: string, params?: {[key: string]: any}): string;
    matchGet(id: string): Match;
    matchSignal(id: string, data: string): string;
    matchList(limit: number, authoritative?: boolean, label?: string | null, minSize?: number, maxSize?: number, query?: string): Match[];
    notificationSend(userId: string, subject: string, content: {[key: string]: any}, code: number, senderId?: string, persistent?: boolean): void;
    notificationsSend(notifications: NotificationRequest[]): void;
    storageWrite(writes: StorageWriteRequest[]): StorageObjectAck[];
    storageRead(reads: StorageReadRequest[]): StorageObject[];
    storageDelete(deletes: StorageDeleteRequest[]): void;
    storageList(callerId: string | undefined, collection: string, limit?: number, cursor?: string): StorageObjectList;
    leaderboardCreate(id: string, authoritative: boolean, sortOrder?: string, operator?: string, resetSchedule?: string, metadata?: {[key: string]: any}): void;
    leaderboardRecordWrite(id: string, ownerId: string, username?: string, score?: number, subscore?: number, metadata?: {[key: string]: any}, overrideOperator?: string): LeaderboardRecord;
    leaderboardRecordsList(id: string, ownerIds?: string[], limit?: number, cursor?: string, overrideExpiry?: number): LeaderboardRecordList;
    leaderboardRecordDelete(id: string, ownerId: string): void;
    accountGetId(userId: string): Account;
    authenticateDevice(id: string, username?: string, create?: boolean): AuthResult;
    authenticateEmail(email: string, password: string, username?: string, create?: boolean): AuthResult;
    multiUpdate(accountUpdates?: AccountUpdate[], storageWrites?: StorageWriteRequest[], storageDeletes?: StorageDeleteRequest[], walletUpdates?: WalletUpdate[], updateLedger?: boolean): {storageWriteAcks: StorageObjectAck[], walletUpdateAcks: WalletUpdateResult[]};
  }

  export interface AuthResult {
    userId: string;
    username: string;
    created: boolean;
  }

  export interface Account {
    userId: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    langTag: string;
    location: string;
    timezone: string;
    metadata: {[key: string]: any};
    wallet: string;
    email: string;
    devices: {id: string}[];
    customId: string;
    createTime: number;
    updateTime: number;
    verifyTime: number;
    disableTime: number;
    onlineIds: string[];
  }

  export interface AccountUpdate {
    userId: string;
    username?: string;
    displayName?: string;
    timezone?: string;
    location?: string;
    langTag?: string;
    avatarUrl?: string;
    metadata?: {[key: string]: any};
  }

  export interface WalletUpdate {
    userId: string;
    changeset: {[key: string]: number};
    metadata?: {[key: string]: any};
  }

  export interface WalletUpdateResult {
    userId: string;
    updated: {[key: string]: number};
    previous: {[key: string]: number};
  }

  export interface Initializer {
    registerRpc(id: string, fn: RpcFunction): void;
    registerMatch(name: string, functions: MatchHandler): void;
    registerMatchmakerMatched(fn: MatchmakerMatchedFunction): void;
    registerBeforeRt(id: string, fn: BeforeHookFunction): void;
    registerAfterRt(id: string, fn: AfterHookFunction): void;
    registerLeaderboardReset(fn: LeaderboardResetFunction): void;
  }

  export type RpcFunction = (ctx: Context, logger: Logger, nk: Nakama, payload: string) => string | void;

  export type MatchmakerMatchedFunction = (ctx: Context, logger: Logger, nk: Nakama, matches: MatchmakerResult[]) => string | void;

  export type BeforeHookFunction = (ctx: Context, logger: Logger, nk: Nakama, data: any) => any;

  export type AfterHookFunction = (ctx: Context, logger: Logger, nk: Nakama, data: any, request: any) => void;

  export type LeaderboardResetFunction = (ctx: Context, logger: Logger, nk: Nakama, leaderboard: Leaderboard, reset: number) => void;

  export type InitModule = (ctx: Context, logger: Logger, nk: Nakama, initializer: Initializer) => void;

  export interface MatchHandler {
    matchInit: MatchInitFunction;
    matchJoinAttempt: MatchJoinAttemptFunction;
    matchJoin: MatchJoinFunction;
    matchLeave: MatchLeaveFunction;
    matchLoop: MatchLoopFunction;
    matchTerminate: MatchTerminateFunction;
    matchSignal: MatchSignalFunction;
  }

  export type MatchInitFunction = (ctx: Context, logger: Logger, nk: Nakama, params: {[key: string]: string}) => {state: any, tickRate: number, label: string};

  export type MatchJoinAttemptFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, presence: Presence, metadata: {[key: string]: string}) => {state: any, accept: boolean, rejectMessage?: string} | null;

  export type MatchJoinFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, presences: Presence[]) => {state: any} | null;

  export type MatchLeaveFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, presences: Presence[]) => {state: any} | null;

  export type MatchLoopFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, messages: MatchMessage[]) => {state: any} | null;

  export type MatchTerminateFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, graceSeconds: number) => {state: any} | null;

  export type MatchSignalFunction = (ctx: Context, logger: Logger, nk: Nakama, dispatcher: MatchDispatcher, tick: number, state: any, data: string) => {state: any, data?: string} | null;

  export interface MatchDispatcher {
    broadcastMessage(opCode: number, data?: string | null, presences?: Presence[] | null, sender?: Presence | null, reliable?: boolean): void;
    matchKick(presences: Presence[]): void;
    matchLabelUpdate(label: string): void;
  }

  export interface Presence {
    userId: string;
    sessionId: string;
    username: string;
    node: string;
    status?: string;
    reason?: number;
  }

  export interface MatchMessage {
    sender: Presence;
    persistence: boolean;
    status: string;
    opCode: number;
    data: string;
    reliable: boolean;
    receiveTimeMs: number;
  }

  export interface Match {
    matchId: string;
    authoritative: boolean;
    label: string;
    size: number;
    presences: Presence[];
    tickRate: number;
    handlerName: string;
  }

  export interface MatchmakerResult {
    properties: {[key: string]: string};
    presence: Presence;
    partyId?: string;
  }

  export interface NotificationRequest {
    userId: string;
    subject: string;
    content: {[key: string]: any};
    code: number;
    senderId?: string;
    persistent?: boolean;
  }

  export interface StorageWriteRequest {
    collection: string;
    key: string;
    userId: string;
    value: {[key: string]: any};
    version?: string;
    permissionRead?: number;
    permissionWrite?: number;
  }

  export interface StorageReadRequest {
    collection: string;
    key: string;
    userId: string;
  }

  export interface StorageDeleteRequest {
    collection: string;
    key: string;
    userId: string;
  }

  export interface StorageObject {
    collection: string;
    key: string;
    userId: string;
    value: {[key: string]: any};
    version: string;
    permissionRead: number;
    permissionWrite: number;
    createTime: number;
    updateTime: number;
  }

  export interface StorageObjectAck {
    collection: string;
    key: string;
    userId: string;
    version: string;
  }

  export interface StorageObjectList {
    objects: StorageObject[];
    cursor?: string;
  }

  export interface LeaderboardRecord {
    leaderboardId: string;
    ownerId: string;
    username: string;
    score: number;
    subscore: number;
    numScore: number;
    metadata: {[key: string]: any};
    createTime: number;
    updateTime: number;
    expiryTime: number;
    rank: number;
    maxNumScore: number;
  }

  export interface LeaderboardRecordList {
    records: LeaderboardRecord[];
    ownerRecords: LeaderboardRecord[];
    nextCursor?: string;
    prevCursor?: string;
    rankCount: number;
  }

  export interface Leaderboard {
    id: string;
    sortOrder: string;
    operator: string;
    resetSchedule: string;
    metadata: {[key: string]: any};
    createTime: number;
    authoritative: boolean;
  }
}