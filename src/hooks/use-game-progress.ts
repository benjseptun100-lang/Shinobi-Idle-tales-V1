import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/src/components/auth-provider";
import { loadCloudSave, syncUserDocuments } from "@/src/lib/cloud-sync";
import { createGameState, type GameState } from "@/src/lib/game";
import { chooseSave, parseSave, saveKey, type GameSave } from "@/src/lib/game-save";
import { restoreIdle } from "@/src/lib/rpg";
import {
  createActionRuntime,
  executeGameAction,
  initialActionResult,
  type ActionResult,
  type GameAction,
} from "@/src/lib/game-actions";

const CLOUD_SYNC_DEBOUNCE_MS = 45_000;
const MY_GUILD_STORAGE_KEY = "shinobi-local-my-guild-v1";

function readLocal(userId: string | null): GameSave | null {
  try {
    const text = localStorage.getItem(saveKey(userId));
    return text ? parseSave(JSON.parse(text)) : null;
  } catch {
    return null;
  }
}

function readGuildId(): string {
  try {
    return localStorage.getItem(MY_GUILD_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function describeCloudError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes("quota exceeded")) {
    return "Quota cloud quotidien atteint (réinitialisation demain). Sauvegarde locale active.";
  }
  if (lower.includes("permission") || lower.includes("missing or insufficient")) {
    return "Accès cloud refusé. Vérifiez que votre e-mail est validé et reconnectez-vous.";
  }
  if (lower.includes("offline") || lower.includes("unavailable") || lower.includes("network")) {
    return "Hors-ligne · sauvegarde locale active.";
  }
  return "Cloud indisponible · sauvegarde locale active.";
}

export function useGameProgress() {
  const { user, authReady } = useAuth();
  const [state, setState] = useState<GameState>(createGameState);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Chargement de la sauvegarde…");
  const [lastSyncError, setLastSyncError] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(() => createActionRuntime(0));

  const result = useRef<ActionResult>(initialActionResult(0));
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const queued = useRef(0);
  const cloudDirtyRef = useRef(false);
  const cloudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cloudSyncingRef = useRef(false);
  const activeSyncPromiseRef = useRef<Promise<boolean> | null>(null);
  const loadedUidRef = useRef<string | null>(null);
  const activeUidRef = useRef<string | null>(null);

  activeUidRef.current = user?.uid ?? null;

  const pushToCloud = useCallback(
    async (force = false): Promise<boolean> => {
      if (!user || !user.emailVerified) return false;
      if (activeSyncPromiseRef.current) {
        const prevOk = await activeSyncPromiseRef.current;
        if (!force) return prevOk;
      }
      if (!force && !cloudDirtyRef.current) return true;

      const run = (async (): Promise<boolean> => {
        cloudSyncingRef.current = true;
        setIsSyncing(true);
        cloudDirtyRef.current = false;
        setStatus("Synchronisation cloud…");
        setLastSyncError("");
        try {
          const snapshot: GameSave = {
            version: 1,
            savedAt: result.current.serverNow || Date.now(),
            state: result.current.state,
          };
          await syncUserDocuments(user, snapshot, readGuildId());
          setStatus(
            `Cloud synchronisé · ${new Date().toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            })}`
          );
          return true;
        } catch (err) {
          cloudDirtyRef.current = true;
          const msg = describeCloudError(err);
          setLastSyncError(msg);
          setStatus(msg);
          return false;
        } finally {
          cloudSyncingRef.current = false;
          setIsSyncing(false);
          activeSyncPromiseRef.current = null;
        }
      })();

      activeSyncPromiseRef.current = run;
      return run;
    },
    [user]
  );

  const scheduleCloudSync = useCallback(() => {
    if (!user || !user.emailVerified) return;
    cloudDirtyRef.current = true;
    if (cloudTimerRef.current) return;
    cloudTimerRef.current = setTimeout(() => {
      cloudTimerRef.current = null;
      void pushToCloud(false);
    }, CLOUD_SYNC_DEBOUNCE_MS);
  }, [pushToCloud, user]);

  useEffect(() => {
    return () => {
      if (cloudTimerRef.current) {
        clearTimeout(cloudTimerRef.current);
        cloudTimerRef.current = null;
      }
    };
  }, []);

  const perform = useCallback(
    async (action: GameAction): Promise<ActionResult | null> => {
      if (queued.current >= 10) return null;
      queued.current++;
      if (action.type !== "sync") setBusy(true);

      const work = queue.current
        .catch(() => {})
        .then(async () => {
          try {
            const next = executeGameAction(
              result.current.state,
              result.current.runtime,
              action,
              Date.now()
            );
            const storageKey = saveKey(activeUidRef.current);
            try {
              localStorage.setItem(
                storageKey,
                JSON.stringify({ version: 1, savedAt: next.serverNow, state: next.state })
              );
            } catch {
              // Optional localStorage
            }
            result.current = next;
            setState(next.state);
            setClock(next.runtime);
            setReady(true);
            if (!activeUidRef.current) {
              setStatus("Sauvegarde locale active");
            }
            if (action.type !== "sync") {
              scheduleCloudSync();
            }
            return next;
          } catch {
            setStatus("Stockage de l’appareil indisponible");
            return null;
          }
        });

      queue.current = work;
      try {
        return (await work) as ActionResult | null;
      } finally {
        queued.current--;
        if (queued.current === 0) setBusy(false);
      }
    },
    [scheduleCloudSync]
  );

  // Initial local load
  useEffect(() => {
    const guest = readLocal(null);
    const now = Date.now();
    result.current = {
      state: guest ? restoreIdle(guest.state, guest.savedAt, now) : createGameState(),
      runtime: createActionRuntime(now),
      message: "",
      serverNow: now,
    };
    setState(result.current.state);
    setClock(result.current.runtime);
    setStatus("Sauvegarde locale active");
    setReady(true);
  }, []);

  // Cloud load & merge once per authenticated verified user
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      if (cloudTimerRef.current) {
        clearTimeout(cloudTimerRef.current);
        cloudTimerRef.current = null;
      }
      cloudDirtyRef.current = false;
      setLastSyncError("");
      if (loadedUidRef.current !== null) {
        loadedUidRef.current = null;
        const guest = readLocal(null);
        const now = Date.now();
        const nextState = guest ? restoreIdle(guest.state, guest.savedAt, now) : createGameState();
        const nextRuntime = createActionRuntime(now);
        result.current = {
          state: nextState,
          runtime: nextRuntime,
          message: "",
          serverNow: now,
        };
        setState(nextState);
        setClock(nextRuntime);
      }
      setStatus("Sauvegarde locale active");
      return;
    }
    if (!user.emailVerified) {
      setLastSyncError("");
      setStatus("Vérifiez votre e-mail pour activer le cloud");
      return;
    }
    if (loadedUidRef.current === user.uid) return;
    loadedUidRef.current = user.uid;

    let cancelled = false;
    (async () => {
      setStatus("Chargement de la sauvegarde cloud…");
      setLastSyncError("");
      const now = Date.now();
      const localSave = readLocal(user.uid) ?? readLocal(null);
      let cloudSave: GameSave | null = null;
      try {
        cloudSave = await loadCloudSave(user.uid);
      } catch (err) {
        if (!cancelled) {
          const msg = describeCloudError(err);
          setLastSyncError(msg);
          setStatus(msg);
        }
        return;
      }
      if (cancelled) return;

      const best = chooseSave(localSave, cloudSave);
      if (best) {
        const restoredState = restoreIdle(best.state, Math.min(best.savedAt, now), now);
        const nextRuntime = createActionRuntime(now);
        result.current = {
          state: restoredState,
          runtime: nextRuntime,
          message: "",
          serverNow: now,
        };
        try {
          localStorage.setItem(
            saveKey(user.uid),
            JSON.stringify({ version: 1, savedAt: now, state: restoredState })
          );
        } catch {
          // Optional
        }
        setState(restoredState);
        setClock(nextRuntime);
      }

      if (!cloudSave || (localSave && localSave.savedAt > cloudSave.savedAt)) {
        cloudDirtyRef.current = true;
        await pushToCloud(true);
      } else {
        setStatus("Cloud connecté et à jour");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, pushToCloud, user]);

  const sync = useCallback(async () => {
    await perform({ type: "sync" });
  }, [perform]);

  const syncCloudNow = useCallback(async () => {
    if (cloudTimerRef.current) {
      clearTimeout(cloudTimerRef.current);
      cloudTimerRef.current = null;
    }
    await perform({ type: "sync" });
    return await pushToCloud(true);
  }, [perform, pushToCloud]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!queued.current && document.visibilityState !== "hidden") {
        void sync();
      }
    }, 1000);
    const flush = () => {
      if (document.visibilityState === "hidden" && !queued.current) {
        void sync();
        if (cloudDirtyRef.current) {
          void pushToCloud(false);
        }
      }
    };
    const onOnline = () => {
      if (cloudDirtyRef.current) {
        void pushToCloud(false);
      }
    };
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("online", onOnline);
    };
  }, [pushToCloud, sync]);

  const importSave = useCallback(
    (save: GameSave) => {
      const now = Date.now();
      const restoredState = restoreIdle(save.state, Math.min(save.savedAt, now), now);
      const nextRuntime = createActionRuntime(now);
      const next: ActionResult = {
        state: restoredState,
        runtime: nextRuntime,
        message: "Sauvegarde importée avec succès !",
        serverNow: now,
      };
      try {
        localStorage.setItem(
          saveKey(activeUidRef.current),
          JSON.stringify({ version: 1, savedAt: now, state: restoredState })
        );
      } catch {
        // Optional localStorage
      }
      result.current = next;
      setState(restoredState);
      setClock(nextRuntime);
      setStatus("Sauvegarde importée");
      setReady(true);
      scheduleCloudSync();
    },
    [scheduleCloudSync]
  );

  return {
    state,
    runtime: clock,
    act: perform,
    ready,
    busy,
    userId: user?.uid ?? null,
    status,
    lastSyncError,
    isSyncing,
    sync,
    syncCloudNow,
    importSave,
  };
}
