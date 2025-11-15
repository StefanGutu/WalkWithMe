import type { LatLng } from "@/domain/geo/grid";
import { cellCenter } from "@/domain/geo/grid";
import { syncBatchToFirebase } from "@/domain/tracking/sync";
import {
    createInitialTrackingState,
    handleLocationUpdate,
    type TrackingState,
} from "@/domain/tracking/tracker";
import { useAuth } from "@/utils/firebase/AuthContext";
import { db } from "@/utils/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import { AppState, AppStateStatus } from "react-native";

type TrackingContextType = {
  trackingState: TrackingState;
  visitedCellsLocations: LatLng[];
  onLocationUpdate: (newLoc: LatLng) => void;
  flushBuffer: () => void;
};

const TrackingContext = createContext<TrackingContextType | undefined>(
  undefined
);

export function TrackingProvider({ children }: { children: React.ReactNode }) {
  const [trackingState, setTrackingState] = useState<TrackingState>(() =>
    createInitialTrackingState()
  );

  const [visitedCellsLocations, setVisitedCellsLocations] = useState<LatLng[]>(
    []
  );

  const { user } = useAuth();
  const clientIdRef = useRef<string | undefined>(undefined);
  const loadedOnceRef = useRef(false);

  useEffect(() => {
    clientIdRef.current = user?.uid;
  }, [user]);

  // Când user-ul se loghează, încărcăm progresul din Firestore (o singură dată)
  useEffect(() => {
    const loadFromBackend = async () => {
      if (!user?.uid || loadedOnceRef.current) {
        return;
      }
      loadedOnceRef.current = true;

      try {
        const clientRef = doc(db, "clients", user.uid);
        const snap = await getDoc(clientRef);

        if (!snap.exists()) {
          console.log(
            "[TRACKING] Niciun document client existent pentru acest user."
          );
          return;
        }

        const data = snap.data() as any;
        const mapGridIds: string[] = data.mapGridIds ?? [];
        const accumulatedScore: number =
          typeof data.accumulatedScore === "number"
            ? data.accumulatedScore
            : 0;

        console.log(
          "[TRACKING] Loaded from backend:",
          mapGridIds.length,
          "celule vizitate, scor:",
          accumulatedScore
        );

        // 1) Actualizăm trackingState: puncte + celulele vizitate (merge, nu overwrite)
        setTrackingState((prev) => {
          const mergedVisited = new Set<string>(prev.visitedCells);
          for (const id of mapGridIds) {
            mergedVisited.add(id);
          }

          return {
            ...prev,
            points: Math.max(prev.points, accumulatedScore),
            visitedCells: mergedVisited,
          };
        });

        // 2) Cercuri pe hartă – adăugăm doar ce nu avem deja
        setVisitedCellsLocations((prev) => {
          const existingCenters = new Set(
            prev.map((p) => `${p.lat}_${p.lng}`)
          );

          const centersFromDb: LatLng[] = mapGridIds
            .map((cellId) => cellCenter(cellId))
            .filter(
              (center) =>
                !existingCenters.has(`${center.lat}_${center.lng}`)
            );

          return [...prev, ...centersFromDb];
        });
      } catch (err) {
        console.error("[TRACKING] Eroare la loadFromBackend:", err);
      }
    };

    loadFromBackend();
  }, [user]);

  const pendingCellsRef = useRef<string[]>([]);
  const pendingPointsRef = useRef<number>(0);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  const flushBuffer = useCallback(() => {
    if (
      pendingCellsRef.current.length === 0 &&
      pendingPointsRef.current === 0
    ) {
      return;
    }

    const clientId = clientIdRef.current;
    if (!clientId) {
      console.warn("[FLUSH] clientId lipsă, nu trimit la backend");
      return;
    }

    const cellsToSync = [...new Set(pendingCellsRef.current)]; // celule unice
    const pointsToSync = pendingPointsRef.current;

    // resetăm bufferul înainte de request
    pendingCellsRef.current = [];
    pendingPointsRef.current = 0;

    console.log(
      "[FLUSH] Trimit la backend:",
      cellsToSync.length,
      "celule unice:",
      cellsToSync,
      "și",
      pointsToSync,
      "puncte pentru clientId:",
      clientId
    );

    syncBatchToFirebase(clientId, cellsToSync, pointsToSync).catch((err) => {
      console.error("[SYNC] Eroare la syncBatchToFirebase:", err);
    });
  }, []);

  // AppState: când mergem în background, facem flush
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (appState.current === "active" && nextState === "background") {
        console.log("[APPSTATE] Mergem în background, flush buffer...");
        flushBuffer();
      }

      appState.current = nextState;
    });

    return () => {
      sub.remove();
    };
  }, [flushBuffer]);

  // primește locații noi din MapScreen
  const onLocationUpdate = useCallback((newLoc: LatLng) => {
    setTrackingState((prevState) => {
      const result = handleLocationUpdate(prevState, newLoc);

      // 1) UI – cerc nou doar dacă e celulă nouă (centrul celulei)
      if (result.newCellVisited) {
        const center = cellCenter(result.lastCellId);

        setVisitedCellsLocations((prev) => {
          if (!prev.some((loc) => loc.lat === center.lat && loc.lng === center.lng)) {
            return [...prev, center];
          }
          return prev;
        });

        // 2) BUFFER – adăugăm celula în buffer doar dacă nu e deja
        if (!pendingCellsRef.current.includes(result.lastCellId)) {
          pendingCellsRef.current.push(result.lastCellId);
        }
      }

      pendingPointsRef.current += result.gainedPoints;

      // Flush automat dacă avem 10+ celule în buffer
      if (pendingCellsRef.current.length >= 10) {
        const clientId = clientIdRef.current;
        if (clientId) {
          const cellsToSync = [...new Set(pendingCellsRef.current)];
          const pointsToSync = pendingPointsRef.current;

          pendingCellsRef.current = [];
          pendingPointsRef.current = 0;

          console.log(
            "[FLUSH AUTO] Trimit la backend:",
            cellsToSync.length,
            "celule,",
            pointsToSync,
            "puncte"
          );

          syncBatchToFirebase(clientId, cellsToSync, pointsToSync).catch(
            (err) => {
              console.error("[SYNC AUTO] Eroare:", err);
            }
          );
        }
      }

    // =========================== UNCOMMENT FOR DEBUGGING ===========================
    //   console.log("Total points:", result.state.points);
    //   console.log(
    //     "Buffer acum:",
    //     pendingCellsRef.current.length,
    //     "celule,",
    //     pendingPointsRef.current,
    //     "puncte"
    //   );
    // =========================== UNCOMMENT FOR DEBUGGING ===========================
    
      return result.state;
    });
  }, []);

  const value: TrackingContextType = {
    trackingState,
    visitedCellsLocations,
    onLocationUpdate,
    flushBuffer,
  };

  return (
    <TrackingContext.Provider value={value}>
      {children}
    </TrackingContext.Provider>
  );
}

export function useTracking() {
  const context = useContext(TrackingContext);
  if (!context) {
    throw new Error("useTracking must be used within a TrackingProvider");
  }
  return context;
}
