import { normalizeSearchText } from "@/lib/utils";
import type { ProjectListItem } from "@/types/project";

export interface SmartSearchResult {
  results: ProjectListItem[];
  intentTags: string[];
  wantsNearMe: boolean;
}

const STOP_WORDS = new Set([
  "du",
  "an",
  "bat",
  "dong",
  "san",
  "tai",
  "o",
  "khu",
  "vuc",
  "gan",
  "co",
  "xem",
  "tim",
  "kiem",
  "cho",
  "toi",
  "mua",
  "ban",
  "nhung",
  "cac",
  "la",
  "cua",
]);

const REGION_ALIASES: Array<{ region: string; patterns: RegExp }> = [
  {
    region: "TP.HCM",
    patterns: /\b(tphcm|tp hcm|ho chi minh|sai gon|saigon|thu duc|quan \d+|binh thanh|nha be)\b/,
  },
  {
    region: "Bình Dương",
    patterns: /\b(binh duong|thuan an|di an|thu dau mot|lai thieu|vinh phu|tan uyen)\b/,
  },
  {
    region: "Đồng Nai",
    patterns: /\b(dong nai|bien hoa|long thanh|nhon trach)\b/,
  },
  {
    region: "Long An",
    patterns: /\b(long an|ben luc|duc hoa|can giuoc)\b/,
  },
  {
    region: "Bà Rịa - Vũng Tàu",
    patterns: /\b(vung tau|ba ria|phu my)\b/,
  },
];

export function runSmartProjectSearch(
  projects: ProjectListItem[],
  rawQuery: string
): SmartSearchResult {
  const norm = normalizeSearchText(rawQuery);
  if (!norm) {
    return { results: projects, intentTags: [], wantsNearMe: false };
  }

  const intentTags: string[] = [];
  const wants360 = /\b(360|virtual|ao|thuc te ao|vr)\b/.test(norm);
  const wantsModelHouse = /\b(nha mau|sales gallery|tham quan)\b/.test(norm);
  const wantsVideo = /\b(video|review|youtube|tiktok)\b/.test(norm);
  const wantsNearMe = /\b(gan toi|gan day|xung quanh|quanh day)\b/.test(norm);
  const wantsRiver = /\b(ven song|view song|riverside|song sai gon)\b/.test(norm);

  if (wants360) intentTags.push("Có Tour 360°");
  if (wantsModelHouse) intentTags.push("Có Nhà mẫu");
  if (wantsVideo) intentTags.push("Có Video Review");
  if (wantsRiver) intentTags.push("Ven sông");
  if (wantsNearMe) intentTags.push("Gần vị trí của bạn");

  let detectedRegion: string | null = null;
  for (const r of REGION_ALIASES) {
    if (r.patterns.test(norm)) {
      detectedRegion = r.region;
      intentTags.push(`Khu vực: ${r.region}`);
      break;
    }
  }

  // Extract remaining meaningful tokens for weighted scoring
  const cleanTokens = norm
    .replace(/\b(360|virtual|vr|nha mau|gan toi|gan day|video|review)\b/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const scored: Array<{ project: ProjectListItem; score: number }> = [];

  for (const project of projects) {
    if (wants360 && !project.has360) continue;
    if (wantsModelHouse && !project.hasModelHouse) continue;
    if (wantsVideo && !project.hasVideo) continue;

    const titleNorm = normalizeSearchText(project.title);
    const locNorm = normalizeSearchText(`${project.location} ${project.region}`);
    const devNorm = normalizeSearchText(`${project.developer || ""} ${project.bank || ""}`);
    const extraNorm = normalizeSearchText(
      `${project.slogan || ""} ${project.summaryText || ""} ${project.tqTitleSub || ""} ${(project.tqList || [])
        .map((i) => `${i.title || ""} ${i.desc || ""}`)
        .join(" ")}`
    );
    const fullText = `${titleNorm} ${locNorm} ${devNorm} ${extraNorm}`;

    let score = 0;

    if (detectedRegion && project.region === detectedRegion) {
      score += 25;
    }

    if (wantsRiver && /(song|riverside|river|ven song)/.test(fullText)) {
      score += 20;
    }

    // Direct phrase match on title or location gets highest boost
    if (titleNorm.includes(norm)) score += 100;
    else if (locNorm.includes(norm)) score += 60;
    else if (devNorm.includes(norm)) score += 50;

    let matchedTokens = 0;
    for (const token of cleanTokens) {
      if (titleNorm.includes(token)) {
        score += 30;
        matchedTokens++;
      } else if (locNorm.includes(token)) {
        score += 18;
        matchedTokens++;
      } else if (devNorm.includes(token)) {
        score += 15;
        matchedTokens++;
      } else if (extraNorm.includes(token)) {
        score += 8;
        matchedTokens++;
      }
    }

    // If user typed concrete tokens beyond pure intent flags, require at least one match
    if (cleanTokens.length > 0 && matchedTokens === 0 && !detectedRegion && !wantsRiver) {
      continue;
    }

    // If only intent flags were used (e.g. "có 360" or "gần tôi"), include all matching flag items
    if (cleanTokens.length === 0 || score > 0) {
      if (project.has360) score += 2;
      scored.push({ project, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    results: scored.map((s) => s.project),
    intentTags,
    wantsNearMe,
  };
}
