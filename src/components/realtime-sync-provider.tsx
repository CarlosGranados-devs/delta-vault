"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type RealtimeStatus = "connected" | "reconnecting" | "offline";

type SubscribeStatus = Parameters<
  NonNullable<Parameters<RealtimeChannel["subscribe"]>[0]>
>[0];

interface RealtimeSyncContextValue {
  status: RealtimeStatus;
}

const RealtimeSyncContext = createContext<RealtimeSyncContextValue>({
  status: "offline",
});

export function useRealtimeSync() {
  return useContext(RealtimeSyncContext);
}

/**
 * Mantiene un canal de Supabase Realtime abierto para el usuario autenticado.
 *
 * Cada INSERT/UPDATE/DELETE en sus tablas (desde cualquier dispositivo) dispara
 * un `router.refresh()` con debounce de 300 ms, de modo que los Server
 * Components vuelven a leer los datos sin recargar la página.
 *
 * También escucha `visibilitychange`, `focus` y `online` para reconectar el
 * canal y sincronizar cuando la PWA vuelve del segundo plano en iOS/Android.
 */
export function RealtimeSyncProvider({
  userId,
  children,
}: {
  userId: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<RealtimeStatus>(
    isSupabaseConfigured ? "reconnecting" : "offline"
  );

  const channelRef = useRef<RealtimeChannel | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stoppedRef = useRef(false);
  const statusRef = useRef<RealtimeStatus>(
    isSupabaseConfigured ? "reconnecting" : "offline"
  );

  const setSyncStatus = useCallback((next: RealtimeStatus) => {
    statusRef.current = next;
    if (!stoppedRef.current) setStatus(next);
  }, []);

  const scheduleRefresh = useCallback(
    (fromEvent = false) => {
      if (stoppedRef.current) return;
      if (fromEvent) {
        // No guardamos lastEventAt porque ya no está en el contexto
        // (puedes re-agregar si lo necesitas después).
      }
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null;
        if (!stoppedRef.current) router.refresh();
      }, 300);
    },
    [router]
  );

  const teardownChannel = useCallback(() => {
    if (refreshTimer.current) {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = null;
    }
    if (channelRef.current) {
      const supabase = createClient();
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (!isSupabaseConfigured || !userId) {
      setSyncStatus("offline");
      return;
    }

    const supabase = createClient();

    if (channelRef.current) {
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    setSyncStatus("reconnecting");

    const channel = supabase
      .channel("deltavault-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          // Cambio remoto (u originado en otra pestaña/dispositivo).
          scheduleRefresh(true);
        }
      )
      .subscribe((state: SubscribeStatus, error?: Error) => {
        if (state === "SUBSCRIBED") {
          setSyncStatus("connected");
          // Recupera cambios que hayan ocurrido mientras estaba desconectado.
          scheduleRefresh();
          return;
        }
        if (
          state === "CHANNEL_ERROR" ||
          state === "TIMED_OUT" ||
          state === "CLOSED"
        ) {
          if (error) {
            console.warn("[DeltaVault Realtime]", error.message);
          }
          setSyncStatus("reconnecting");
        }
      });

    channelRef.current = channel;
  }, [scheduleRefresh, setSyncStatus, userId]);

  useEffect(() => {
    stoppedRef.current = false;
    connect();

    const handleVisible = () => {
      if (document.visibilityState !== "visible") return;
      // La PWA pudo quedar suspendida: recreamos el canal y refrescamos.
      connect();
      scheduleRefresh();
    };

    const handleFocus = () => {
      if (statusRef.current !== "connected") connect();
      scheduleRefresh();
    };

    const handleOnline = () => {
      if (statusRef.current !== "connected") connect();
      scheduleRefresh();
    };

    document.addEventListener("visibilitychange", handleVisible);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);

    return () => {
      stoppedRef.current = true;
      document.removeEventListener("visibilitychange", handleVisible);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      teardownChannel();
    };
  }, [connect, scheduleRefresh, teardownChannel]);

  const value = useMemo<RealtimeSyncContextValue>(
    () => ({ status }),
    [status]
  );

  return (
    <RealtimeSyncContext.Provider value={value}>
      {children}
    </RealtimeSyncContext.Provider>
  );
}
