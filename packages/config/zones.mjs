/**
 * Builds Next.js Multi-Zones `beforeFiles` rewrite rules for gradual extraction
 * from Modular Monolith (single Vercel project) to independent micro-frontend zones.
 *
 * When a `*_ZONE_URL` env var is unset or empty, zero rules are emitted for that domain,
 * so `apps/web` serves it locally with 0ms proxy overhead.
 *
 * @param {NodeJS.ProcessEnv} [env=process.env]
 * @returns {Array<{ source: string; destination: string }>}
 */
function cleanOrigin(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw.trim().replace(/\/+$/, "");
}

export function buildZoneRewrites(env = process.env) {
  const rules = [];

  const newsOrigin = cleanOrigin(env.NEWS_ZONE_URL);
  if (newsOrigin) {
    rules.push(
      { source: "/tin-tuc", destination: `${newsOrigin}/tin-tuc` },
      { source: "/tin-tuc/:path+", destination: `${newsOrigin}/tin-tuc/:path+` },
      { source: "/tin-tuc-static/:path+", destination: `${newsOrigin}/tin-tuc-static/:path+` },
      { source: "/api/news", destination: `${newsOrigin}/api/news` }
    );
  }

  const campaignsOrigin = cleanOrigin(env.CAMPAIGNS_ZONE_URL);
  if (campaignsOrigin) {
    rules.push(
      { source: "/avatar", destination: `${campaignsOrigin}/avatar` },
      { source: "/avatar/:path+", destination: `${campaignsOrigin}/avatar/:path+` },
      { source: "/invitations", destination: `${campaignsOrigin}/invitations` },
      { source: "/invitations/:path+", destination: `${campaignsOrigin}/invitations/:path+` },
      { source: "/share/:path+", destination: `${campaignsOrigin}/share/:path+` },
      { source: "/campaigns-static/:path+", destination: `${campaignsOrigin}/campaigns-static/:path+` },
      { source: "/api/avatar-frame", destination: `${campaignsOrigin}/api/avatar-frame` },
      { source: "/api/download", destination: `${campaignsOrigin}/api/download` }
    );
  }

  const adminOrigin = cleanOrigin(env.ADMIN_ZONE_URL);
  if (adminOrigin) {
    rules.push(
      { source: "/dashboard", destination: `${adminOrigin}/dashboard` },
      { source: "/dashboard/:path+", destination: `${adminOrigin}/dashboard/:path+` },
      { source: "/admin-static/:path+", destination: `${adminOrigin}/admin-static/:path+` }
    );
  }

  return rules;
}
