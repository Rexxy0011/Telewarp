"use client";

import { useCallback, useEffect, useRef } from "react";

interface RetroAudioOptions {
  volume: number; // 0..100
  sfxEnabled: boolean;
  muted: boolean;
  /** Disables analog RF static hiss and CRT flyback whine on modern digital TVs (e.g. 2020s Samsung QLED) */
  digitalEra?: boolean;
}

/**
 * Procedural Web Audio synthesizer for authentic TV sounds:
 * - Analog eras: RF static noise loop + CRT relay thump & flyback whine
 * - Modern digital era (2020s): zero static hiss, soft modern UI click/chime
 */
export function useRetroAudio({
  volume,
  sfxEnabled,
  muted,
  digitalEra = false,
}: RetroAudioOptions) {
  const ctxRef = useRef<AudioContext | null>(null);
  const staticGainRef = useRef<GainNode | null>(null);
  const staticSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const staticActiveRef = useRef(false);

  const ensureContext = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const effectiveGain = useCallback(
    (scale: number) => {
      if (muted || !sfxEnabled) return 0;
      return Math.max(0, Math.min(1, (volume / 100) * scale));
    },
    [muted, sfxEnabled, volume]
  );

  // Sync static gain when volume/mute/sfx/digitalEra changes (immediately silence static on 2020s)
  useEffect(() => {
    const ctx = ctxRef.current;
    const gain = staticGainRef.current;
    if (!ctx || !gain) return;
    if (digitalEra) {
      staticActiveRef.current = false;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      return;
    }
    const target = staticActiveRef.current ? effectiveGain(0.16) : 0;
    gain.gain.setTargetAtTime(target, ctx.currentTime, 0.04);
  }, [effectiveGain, digitalEra]);

  const startStatic = useCallback(() => {
    // Modern 2020s Samsung QLED has zero analog RF static/shuttling noise
    if (digitalEra) return;
    const ctx = ensureContext();
    if (!ctx) return;

    if (!staticSourceRef.current) {
      // Generate a 2-second seamless noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Blend white + slightly warm filtered noise for analog RF hiss
        lastOut = (lastOut + 0.12 * white) / 1.12;
        data[i] = white * 0.45 + lastOut * 0.85;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 2400;
      bandpass.Q.value = 0.6;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      staticSourceRef.current = source;
      staticGainRef.current = gain;
    }

    staticActiveRef.current = true;
    const gain = staticGainRef.current;
    if (gain) {
      gain.gain.setTargetAtTime(effectiveGain(0.16), ctx.currentTime, 0.03);
    }
  }, [digitalEra, effectiveGain, ensureContext]);

  const stopStatic = useCallback(() => {
    staticActiveRef.current = false;
    const ctx = ctxRef.current;
    const gain = staticGainRef.current;
    if (ctx && gain) {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    }
  }, []);

  const playClick = useCallback(() => {
    const g = effectiveGain(0.22);
    if (g <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.032);

    gain.gain.setValueAtTime(g, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }, [effectiveGain, ensureContext]);

  const playPowerOn = useCallback(() => {
    const g = effectiveGain(0.28);
    if (g <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Modern 2020s QLED: clean subtle two-note digital chime instead of CRT relay + flyback whine
    if (digitalEra) {
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(g * 0.25, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
      return;
    }

    // 1. Heavy mechanical relay thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(150, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    thumpGain.gain.setValueAtTime(g, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.12);

    // 2. Subtle CRT flyback capacitor charge sweep
    const whine = ctx.createOscillator();
    const whineGain = ctx.createGain();
    whine.type = "sine";
    whine.frequency.setValueAtTime(1400, now + 0.03);
    whine.frequency.exponentialRampToValueAtTime(9800, now + 0.34);
    whineGain.gain.setValueAtTime(0.001, now + 0.03);
    whineGain.gain.linearRampToValueAtTime(g * 0.18, now + 0.14);
    whineGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.38);
    whine.connect(whineGain);
    whineGain.connect(ctx.destination);
    whine.start(now + 0.03);
    whine.stop(now + 0.4);
  }, [digitalEra, effectiveGain, ensureContext]);

  const playPowerOff = useCallback(() => {
    const g = effectiveGain(0.24);
    if (g <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(3200, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);

    gain.gain.setValueAtTime(g * 0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }, [effectiveGain, ensureContext]);

  const playWarp = useCallback(() => {
    const g = effectiveGain(0.22);
    if (g <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(350, now + 0.32);

    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.32);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(g * 0.45, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }, [effectiveGain, ensureContext]);

  useEffect(() => {
    return () => {
      try {
        staticSourceRef.current?.stop();
        ctxRef.current?.close();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  return {
    startStatic,
    stopStatic,
    playClick,
    playPowerOn,
    playPowerOff,
    playWarp,
  };
}
