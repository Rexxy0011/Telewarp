"use client";

import { useEffect, useMemo, useState } from "react";
import { CATALOG as STARTER_CATALOG } from "@/data/catalog";
import { ERA_ORDER } from "@/lib/eras";
import type { ChannelClip, EraId } from "@/lib/types";

interface EraJsonPayload {
  era: EraId;
  updatedAt?: string;
  count?: number;
  clips?: ChannelClip[];
}

// Module-level cache & in-flight deduplication (100% React 19 Strict Mode safe)
const resolvedEraCache = new Map<EraId, ChannelClip[]>();
const inFlightEraPromises = new Map<EraId, Promise<ChannelClip[] | null>>();

function fetchEraClips(eraId: EraId): Promise<ChannelClip[] | null> {
  const cached = resolvedEraCache.get(eraId);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightEraPromises.get(eraId);
  if (existing) return existing;

  const promise = fetch(`/data/${eraId}.json`)
    .then((res) => (res.ok ? (res.json() as Promise<EraJsonPayload>) : null))
    .then((payload) => {
      if (payload?.clips && payload.clips.length > 0) {
        resolvedEraCache.set(eraId, payload.clips);
        return payload.clips;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inFlightEraPromises.delete(eraId);
    });

  inFlightEraPromises.set(eraId, promise);
  return promise;
}

/**
 * Lazily loads static per-decade JSON files from /data/{era}.json
 * while immediately serving starter seeds for zero-latency first render.
 * Scales to thousands of channels per era at $0 runtime API cost.
 */
export function useEraCatalog(era: EraId, allErasMode: boolean) {
  const [byEra, setByEra] = useState<Partial<Record<EraId, ChannelClip[]>>>(() => ({
    "90s": resolvedEraCache.get("90s") ?? STARTER_CATALOG.filter((c) => c.era === "90s"),
    "2000s": resolvedEraCache.get("2000s") ?? STARTER_CATALOG.filter((c) => c.era === "2000s"),
    "2010s": resolvedEraCache.get("2010s") ?? STARTER_CATALOG.filter((c) => c.era === "2010s"),
    "2020s": resolvedEraCache.get("2020s") ?? STARTER_CATALOG.filter((c) => c.era === "2020s"),
  }));

  useEffect(() => {
    let active = true;
    const targets: EraId[] = allErasMode ? ERA_ORDER : [era];

    for (const targetEra of targets) {
      fetchEraClips(targetEra).then((loaded) => {
        if (!active || !loaded) return;
        setByEra((prev) => {
          if (prev[targetEra] === loaded) return prev;
          return { ...prev, [targetEra]: loaded };
        });
      });
    }

    return () => {
      active = false;
    };
  }, [era, allErasMode]);

  const clips = useMemo(() => {
    if (!allErasMode) {
      return byEra[era] ?? [];
    }
    return ERA_ORDER.flatMap((id) => byEra[id] ?? []);
  }, [allErasMode, byEra, era]);

  return clips;
}
