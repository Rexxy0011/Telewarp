"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface YTPlayerInstance {
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  loadPlaylist: (options: {
    list: string;
    listType: "playlist";
    index?: number;
    startSeconds?: number;
  }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getDuration: () => number;
  getCurrentTime: () => number;
  getVideoData: () => { video_id?: string; title?: string; author?: string };
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: Record<string, unknown>
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();

  if (!ytApiPromise) {
    ytApiPromise = new Promise<void>((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve();
      };

      const existing = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    });
  }

  return ytApiPromise;
}

interface UseYouTubePlayerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  volume: number;
  muted: boolean;
  poweredOn: boolean;
  onPlaying: (info: { videoId: string; title: string; duration: number }) => void;
  onEnded: () => void;
  onError: (code: number) => void;
  onBuffering: () => void;
}

export function useYouTubePlayer({
  containerRef,
  volume,
  muted,
  poweredOn,
  onPlaying,
  onEnded,
  onError,
  onBuffering,
}: UseYouTubePlayerProps) {
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [isReady, setIsReady] = useState(false);

  const poweredOnRef = useRef(poweredOn);
  useEffect(() => {
    poweredOnRef.current = poweredOn;
  }, [poweredOn]);

  // Strict video-ID lock so stale PLAYING/PAUSED events from a previous era or channel are always ignored
  const activeVideoIdRef = useRef<string | null>(null);
  const isPlaylistActiveRef = useRef(false);
  const isSwitchingRef = useRef(false);

  // Keep latest callbacks in refs so YT.Player never re-instantiates
  const callbacksRef = useRef({ onPlaying, onEnded, onError, onBuffering });
  useEffect(() => {
    callbacksRef.current = { onPlaying, onEnded, onError, onBuffering };
  }, [onPlaying, onEnded, onError, onBuffering]);

  const volumeRef = useRef({ volume, muted });
  useEffect(() => {
    volumeRef.current = { volume, muted };
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      p.setVolume(volume);
      if (muted) p.mute();
      else p.unMute();
    } catch {
      // Player might not be fully initialized yet
    }
  }, [volume, muted, isReady]);

  useEffect(() => {
    let cancelled = false;

    loadYouTubeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      // Create an inner mount node so React never conflicts with YouTube replacing the element with an <iframe>
      const host = containerRef.current;
      host.innerHTML = "";
      const mountEl = document.createElement("div");
      mountEl.style.width = "100%";
      mountEl.style.height = "100%";
      host.appendChild(mountEl);

      const player = new window.YT.Player(mountEl, {
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          enablejsapi: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          cc_load_policy: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: { target: YTPlayerInstance }) => {
            if (cancelled) return;
            playerRef.current = event.target;
            event.target.setVolume(volumeRef.current.volume);
            if (volumeRef.current.muted) event.target.mute();
            setIsReady(true);
          },
          onStateChange: (event: { data: number; target: YTPlayerInstance }) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;

            if (event.data === YTState.PLAYING) {
              const data = event.target.getVideoData?.() || {};
              const vid = data.video_id || "";
              // Reject stale PLAYING events from a previous era/channel or uninitialized frames
              if (!isPlaylistActiveRef.current) {
                if (!activeVideoIdRef.current || !vid || vid !== activeVideoIdRef.current) {
                  return;
                }
              }
              isSwitchingRef.current = false;
              const duration = event.target.getDuration?.() || 0;
              callbacksRef.current.onPlaying({
                videoId: vid,
                title: data.title || "",
                duration,
              });
            } else if (event.data === YTState.PAUSED) {
              // Broadcast TV never pauses, EXCEPT never resurrect an old video mid-switch or while stopped
              const data = event.target.getVideoData?.() || {};
              const vid = data.video_id || "";
              const matchesExpected =
                isPlaylistActiveRef.current ||
                (Boolean(activeVideoIdRef.current) && vid === activeVideoIdRef.current);

              if (poweredOnRef.current && !isSwitchingRef.current && matchesExpected) {
                callbacksRef.current.onBuffering();
                window.setTimeout(() => {
                  if (poweredOnRef.current && !isSwitchingRef.current) {
                    try {
                      event.target.playVideo();
                    } catch {
                      // Ignore
                    }
                  }
                }, 60);
              }
            } else if (
              event.data === YTState.BUFFERING ||
              event.data === YTState.UNSTARTED ||
              event.data === YTState.CUED
            ) {
              if (poweredOnRef.current) {
                callbacksRef.current.onBuffering();
              }
            } else if (event.data === YTState.ENDED) {
              callbacksRef.current.onEnded();
            }
          },
          onError: (event: { data: number }) => {
            if (cancelled) return;
            callbacksRef.current.onError(event.data);
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore
      }
      playerRef.current = null;
      setIsReady(false);
    };
  }, [containerRef]);

  // Prevent YouTube iframe from permanently stealing keyboard focus
  useEffect(() => {
    const handleBlur = () => {
      const active = document.activeElement;
      if (active && active.tagName === "IFRAME") {
        setTimeout(() => {
          window.focus();
        }, 0);
      }
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);

  const loadVideo = useCallback((videoId: string, startSeconds = 0) => {
    const p = playerRef.current;
    if (!p) return;
    isPlaylistActiveRef.current = false;
    activeVideoIdRef.current = videoId;
    isSwitchingRef.current = true;
    try {
      p.loadVideoById({ videoId, startSeconds: Math.max(0, Math.floor(startSeconds)) });
    } catch {
      // Ignore if player not yet ready
    }
  }, []);

  const loadPlaylist = useCallback((listId: string) => {
    const p = playerRef.current;
    if (!p) return;
    isPlaylistActiveRef.current = true;
    activeVideoIdRef.current = null;
    isSwitchingRef.current = true;
    try {
      p.loadPlaylist({ list: listId, listType: "playlist", index: 0, startSeconds: 0 });
    } catch {
      // Ignore
    }
  }, []);

  const stop = useCallback(() => {
    isPlaylistActiveRef.current = false;
    activeVideoIdRef.current = null;
    isSwitchingRef.current = true;
    try {
      playerRef.current?.stopVideo();
    } catch {
      // Ignore
    }
  }, []);

  const seekTo = useCallback((seconds: number) => {
    try {
      playerRef.current?.seekTo(Math.max(0, seconds), true);
    } catch {
      // Ignore
    }
  }, []);

  const nextInPlaylist = useCallback(() => {
    try {
      playerRef.current?.nextVideo();
    } catch {
      // Ignore
    }
  }, []);

  const prevInPlaylist = useCallback(() => {
    try {
      playerRef.current?.previousVideo();
    } catch {
      // Ignore
    }
  }, []);

  const getCurrentTime = useCallback(() => {
    try {
      return playerRef.current?.getCurrentTime?.() || 0;
    } catch {
      return 0;
    }
  }, []);

  const getDuration = useCallback(() => {
    try {
      return playerRef.current?.getDuration?.() || 0;
    } catch {
      return 0;
    }
  }, []);

  return {
    isReady,
    loadVideo,
    loadPlaylist,
    stop,
    seekTo,
    nextInPlaylist,
    prevInPlaylist,
    getCurrentTime,
    getDuration,
  };
}
