export const BINGO_MAX_NUMBER = 75;

export interface ServerToClientEvents {
  "game:state": (state: { code: string; draws: number[] }) => void;
  "game:drawn": (payload: { number: number }) => void;
  "game:error": (message: string) => void;
}

export interface ClientToServerEvents {
  "game:join": (code: string) => void;
  "game:draw": (code: string) => void;
}