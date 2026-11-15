export declare function createIds(
  storage: Storage | null,
  now?: () => number,
): {
  visitorId: () => string;
  sessionId: (campaign?: string) => string;
};
