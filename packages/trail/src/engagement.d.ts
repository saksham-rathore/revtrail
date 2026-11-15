export declare function createEngagement(onLeave: (durationMs: number) => void): {
  start(): void;
  leave: () => void;
};
