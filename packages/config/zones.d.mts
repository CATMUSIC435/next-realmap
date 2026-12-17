export interface RewriteRule {
  source: string;
  destination: string;
}

export function buildZoneRewrites(env?: NodeJS.ProcessEnv): RewriteRule[];
