import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '../services/firebase';
import { useAuth } from './AuthContext';
import { api } from '../services/api';

const AppDataContext = createContext(null);

const STORAGE_KEYS = {
  recentSearches: 'medicare_recent_searches',
  savedMedicines: 'medicare_saved_medicines',
  scanHistory: 'medicare_scan_history',
};

function readLocal(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppDataProvider({ children }) {
  const { user } = useAuth();
  const [recentSearches, setRecentSearches] = useState(() => readLocal(STORAGE_KEYS.recentSearches));
  const [savedMedicines, setSavedMedicines] = useState(() => readLocal(STORAGE_KEYS.savedMedicines));
  const [scanHistory, setScanHistory] = useState(() => readLocal(STORAGE_KEYS.scanHistory));
  const [systemStatus, setSystemStatus] = useState({
    backend: false,
    gemini: false,
    openfda: true,
    rxnorm: true,
    googleMaps: Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
    firebase: isFirebaseConfigured,
  });

  useEffect(() => {
    let active = true;
    api
      .getHealthStatus()
      .then((status) => {
        if (!active) return;
        setSystemStatus({
          backend: true,
          gemini: Boolean(status?.integrations?.gemini),
          openfda: status?.integrations?.openfda !== false,
          rxnorm: status?.integrations?.rxnorm !== false,
          googleMaps:
            Boolean(status?.integrations?.googleMaps) ||
            Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY),
          firebase: isFirebaseConfigured,
        });
      })
      .catch(() => {
        if (!active) return;
        setSystemStatus((prev) => ({ ...prev, backend: false }));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) return;

    let cancelled = false;
    async function loadUserRecords() {
      try {
        const searchSnap = await getDocs(
          query(
            collection(db, 'users', user.uid, 'recentSearches'),
            orderBy('createdAt', 'desc'),
            limit(12)
          )
        );
        if (!cancelled && !searchSnap.empty) {
          setRecentSearches(searchSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }

        const savedSnap = await getDocs(
          query(
            collection(db, 'users', user.uid, 'savedMedicines'),
            orderBy('savedAt', 'desc'),
            limit(30)
          )
        );
        if (!cancelled && !savedSnap.empty) {
          setSavedMedicines(savedSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }

        const scanSnap = await getDocs(
          query(
            collection(db, 'users', user.uid, 'medicineScans'),
            orderBy('createdAt', 'desc'),
            limit(15)
          )
        );
        if (!cancelled && !scanSnap.empty) {
          setScanHistory(scanSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (err) {
        console.warn('Could not sync Firestore records:', err.message);
      }
    }
    loadUserRecords();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const addRecentSearch = useCallback(
    async (term, meta = {}) => {
      const cleaned = term?.trim();
      if (!cleaned) return;
      const entry = {
        id: encodeURIComponent(cleaned.toLowerCase()),
        term: cleaned,
        category: meta.category || 'All',
        resultCount: typeof meta.resultCount === 'number' ? meta.resultCount : null,
        searchedAt: new Date().toISOString(),
      };

      setRecentSearches((prev) => {
        const next = [entry, ...prev.filter((item) => item.term.toLowerCase() !== cleaned.toLowerCase())].slice(0, 12);
        localStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(next));
        return next;
      });

      if (isFirebaseConfigured && db && user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'recentSearches', entry.id), {
            ...entry,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Failed to persist search in Firestore:', err.message);
        }
      }
    },
    [user]
  );

  const toggleSaveMedicine = useCallback(
    async (medicine) => {
      if (!medicine?.id) return false;
      const exists = savedMedicines.some((m) => m.id === medicine.id);

      if (exists) {
        setSavedMedicines((prev) => {
          const next = prev.filter((m) => m.id !== medicine.id);
          localStorage.setItem(STORAGE_KEYS.savedMedicines, JSON.stringify(next));
          return next;
        });
        if (isFirebaseConfigured && db && user) {
          try {
            await deleteDoc(doc(db, 'users', user.uid, 'savedMedicines', medicine.id));
          } catch (err) {
            console.warn('Firestore delete error:', err.message);
          }
        }
        return false;
      } else {
        const record = {
          id: medicine.id,
          brandName: medicine.brandName || '',
          genericName: medicine.genericName || '',
          manufacturer: medicine.manufacturer || '',
          category: medicine.category || '',
          rxStatus: medicine.rxStatus || 'unknown',
          source: medicine.source || 'OpenFDA',
          savedAt: new Date().toISOString(),
        };
        setSavedMedicines((prev) => {
          const next = [record, ...prev.filter((m) => m.id !== record.id)].slice(0, 50);
          localStorage.setItem(STORAGE_KEYS.savedMedicines, JSON.stringify(next));
          return next;
        });
        if (isFirebaseConfigured && db && user) {
          try {
            await setDoc(doc(db, 'users', user.uid, 'savedMedicines', record.id), {
              ...record,
              savedAt: serverTimestamp(),
            });
          } catch (err) {
            console.warn('Firestore save error:', err.message);
          }
        }
        return true;
      }
    },
    [savedMedicines, user]
  );

  const isMedicineSaved = useCallback(
    (id) => savedMedicines.some((m) => m.id === id),
    [savedMedicines]
  );

  const addScanRecord = useCallback(
    async (scan, dataUrl) => {
      const scanId = `scan_${Date.now()}`;
      let imageUrl = '';

      if (isFirebaseConfigured && storage && user && dataUrl) {
        try {
          const storageRef = ref(storage, `users/${user.uid}/scans/${scanId}.jpg`);
          await uploadString(storageRef, dataUrl, 'data_url');
          imageUrl = await getDownloadURL(storageRef);
        } catch (err) {
          console.warn('Firebase Storage upload skipped:', err.message);
        }
      }

      const record = {
        id: scanId,
        clarity: scan?.clarity || 'unclear',
        brandName: scan?.brandName || '',
        genericName: scan?.genericName || '',
        strength: scan?.strength || '',
        verified: Boolean(scan?.verified),
        matchedMedicineId: scan?.matchedMedicineId || '',
        imageUrl,
        scannedAt: new Date().toISOString(),
      };

      setScanHistory((prev) => {
        const next = [record, ...prev].slice(0, 15);
        localStorage.setItem(STORAGE_KEYS.scanHistory, JSON.stringify(next));
        return next;
      });

      if (isFirebaseConfigured && db && user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'medicineScans', scanId), {
            ...record,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Firestore scan save error:', err.message);
        }
      }

      return record;
    },
    [user]
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    localStorage.removeItem(STORAGE_KEYS.recentSearches);
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        recentSearches,
        savedMedicines,
        scanHistory,
        systemStatus,
        addRecentSearch,
        clearRecentSearches,
        toggleSaveMedicine,
        isMedicineSaved,
        addScanRecord,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
