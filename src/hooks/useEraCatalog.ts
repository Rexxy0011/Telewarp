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

// Module-level cache & in-flight deduplication (React 19 Strict Mode safe)
const resolvedEraCache = new Map<EraId, ChannelClip[]>();
const settledEraSet = new Set<EraId>();
const inFlightEraPromises = new Map<EraId, Promise<ChannelClip[] | null>>();

function fetchEraClips(eraId: EraId): Promise<ChannelClip[] | null> {
  const cached = resolvedEraCache.get(eraId);
  if (cached) {
    settledEraSet.add(eraId);
    return Promise.resolve(cached);
  }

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
      settledEraSet.add(eraId);
      inFlightEraPromises.delete(eraId);
    });

  inFlightEraPromises.set(eraId, promise);
  return promise;
}

/**
 * Loads static per-decade JSON files from /data/{era}.json and quietly prefetches
 * the remaining eras after initial load so switching decades never double-tunes
 * or flashes a starter clip before the full catalog arrives.
 */
export function useEraCatalog(era: EraId, allErasMode: boolean) {
  const [byEra, setByEra] = useState<Partial<Record<EraId, ChannelClip[]>>>(() => ({
    "90s": resolvedEraCache.get("90s") ?? STARTER_CATALOG.filter((c) => c.era === "90s"),
    "2000s": resolvedEraCache.get("2000s") ?? STARTER_CATALOG.filter((c) => c.era === "2000s"),
    "2010s": resolvedEraCache.get("2010s") ?? STARTER_CATALOG.filter((c) => c.era === "2010s"),
    "2020s": resolvedEraCache.get("2020s") ?? STARTER_CATALOG.filter((c) => c.era === "2020s"),
  }));

  const [settledEras, setSettledEras] = useState<Set<EraId>>(
    () => new Set(settledEraSet)
  );

  useEffect(() => {
    let active = true;
    const targets: EraId[] = allErasMode ? ERA_ORDER : [era];

    for (const targetEra of targets) {
      fetchEraClips(targetEra).then((loaded) => {
        if (!active) return;
        if (loaded) {
          setByEra((prev) => {
            if (prev[targetEra] === loaded) return prev;
            return { ...prev, [targetEra]: loaded };
          });
        }
        setSettledEras((prev) => {
          if (prev.has(targetEra)) return prev;
          const next = new Set(prev);
          next.add(targetEra);
          return next;
        });
      });
    }

    // Quietly prefetch the other eras after a short idle delay so era switches are 100% instant
    const prefetchTimer = window.setTimeout(() => {
      if (!active) return;
      for (const otherEra of ERA_ORDER) {
        if (resolvedEraCache.has(otherEra)) continue;
        fetchEraClips(otherEra).then((loaded) => {
          if (!active) return;
          if (loaded) {
            setByEra((prev) => {
              if (prev[otherEra] === loaded) return prev;
              return { ...prev, [otherEra]: loaded };
            });
          }
          setSettledEras((prev) => {
            if (prev.has(otherEra)) return prev;
            const next = new Set(prev);
            next.add(otherEra);
            return next;
          });
        });
      }
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(prefetchTimer);
    };
  }, [era, allErasMode]);

  const clips = useMemo(() => {
    if (!allErasMode) {
      return byEra[era] ?? [];
    }
    return ERA_ORDER.flatMap((id) => byEra[id] ?? []);
  }, [allErasMode, byEra, era]);

  const isEraReady = allErasMode
    ? ERA_ORDER.every((id) => settledEras.has(id))
    : settledEras.has(era);

  return { clips, isEraReady };
}
