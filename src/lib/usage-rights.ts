import { prisma } from "@/lib/prisma";
import { USAGE_RIGHTS_OPTIONS } from "@/lib/constants";

export interface UsageRightsOptionConfig {
  id: string;
  enabled: boolean;
  multiplier: number; // e.g., 0, 0.2, 0.4, 0.7
  ar: string;
  fr: string;
  descAr: string;
  descFr: string;
}

export interface UsageRightsConfig {
  enabled: boolean;
  options: UsageRightsOptionConfig[];
}

export const USAGE_RIGHTS_SETTING_KEY = "usage_rights_config";

export function getDefaultUsageRightsConfig(): UsageRightsConfig {
  return {
    enabled: true,
    options: USAGE_RIGHTS_OPTIONS.map((opt) => ({
      id: opt.id,
      enabled: true,
      multiplier: opt.multiplier,
      ar: opt.ar,
      fr: opt.fr,
      descAr: opt.descAr,
      descFr: opt.descFr,
    })),
  };
}

export function sanitizeUsageRightsConfig(input: unknown): UsageRightsConfig {
  const defaults = getDefaultUsageRightsConfig();
  if (!input || typeof input !== "object") return defaults;

  const raw = input as Partial<UsageRightsConfig>;
  const enabled = typeof raw.enabled === "boolean" ? raw.enabled : defaults.enabled;

  const incomingList = Array.isArray(raw.options) ? raw.options : [];
  const options: UsageRightsOptionConfig[] = defaults.options.map((def) => {
    const found = incomingList.find(
      (o) => o && typeof o === "object" && (o as { id?: unknown }).id === def.id
    ) as Partial<UsageRightsOptionConfig> | undefined;

    if (!found) return def;

    const rawMult = Number(found.multiplier);
    const safeMult = Number.isFinite(rawMult)
      ? Math.min(2, Math.max(0, Math.round(rawMult * 100) / 100))
      : def.multiplier;

    return {
      id: def.id,
      // Always keep ORGANIC_ONLY available as the free baseline if enabled
      enabled: def.id === "ORGANIC_ONLY" ? true : typeof found.enabled === "boolean" ? found.enabled : def.enabled,
      multiplier: def.id === "ORGANIC_ONLY" ? 0 : safeMult,
      ar: typeof found.ar === "string" && found.ar.trim() ? found.ar.trim().slice(0, 80) : def.ar,
      fr: typeof found.fr === "string" && found.fr.trim() ? found.fr.trim().slice(0, 80) : def.fr,
      descAr:
        typeof found.descAr === "string" && found.descAr.trim()
          ? found.descAr.trim().slice(0, 180)
          : def.descAr,
      descFr:
        typeof found.descFr === "string" && found.descFr.trim()
          ? found.descFr.trim().slice(0, 180)
          : def.descFr,
    };
  });

  return { enabled, options };
}

export async function getUsageRightsConfigFromDb(): Promise<UsageRightsConfig> {
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { key: USAGE_RIGHTS_SETTING_KEY },
    });
    if (!row?.value) return getDefaultUsageRightsConfig();
    return sanitizeUsageRightsConfig(JSON.parse(row.value));
  } catch {
    return getDefaultUsageRightsConfig();
  }
}
