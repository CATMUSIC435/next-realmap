export interface HeaderEntry {
  key: string;
  value: string;
}

export interface RemoteImagePattern {
  protocol: "http" | "https";
  hostname: string;
}

export const securityHeaders: HeaderEntry[];
export const remoteImagePatterns: RemoteImagePattern[];
