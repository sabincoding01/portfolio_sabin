"use client";

import { useCallback, useEffect, useState } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  type DocumentData,
} from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import { toast } from "sonner";

export function useFirestoreCrud<T extends { id: string }>(
  collectionName: string,
  fallback: T[] = [],
  _orderField = "createdAt"
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    const db = getFirebaseDb();
    if (!isFirebaseConfigured() || !db) {
      // Defer state updates to avoid synchronous setState inside useEffect / cascading renders
      setTimeout(() => {
        setItems((prev) => (prev.length > 0 ? prev : fallback));
        setLoading(false);
      }, 0);
      return;
    }

    try {
      const snap = await getDocs(
        collection(db, collectionName)
      );
      const data = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
      
      // Ensure unique IDs to prevent rendering duplicate key exceptions in React
      const uniqueData = data.filter((item, index, self) =>
        self.findIndex((i) => i.id === item.id) === index
      );

      setItems(uniqueData.length ? uniqueData : fallback);
    } catch (e) {
      console.error(e);
      setItems(fallback);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [collectionName, fallback]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const create = async (data: Omit<T, "id">) => {
    const db = getFirebaseDb();
    if (!db) {
      // Local/Demo Mode fallback: perform CRUD operations in local React state
      const newItem = {
        id: Math.random().toString(36).substring(2, 11),
        ...data,
      } as T;
      setItems((prev) => [newItem, ...prev]);
      toast.success("Created successfully (Demo mode)");
      return;
    }

    try {
      const cleanData = { ...data } as Record<string, unknown>;
      delete cleanData.id;
      await addDoc(collection(db, collectionName), cleanData as DocumentData);
      toast.success("Created successfully");
      await fetchItems();
    } catch (e) {
      console.error("Create error:", e);
      toast.error("Failed to create item");
    }
  };

  const update = async (id: string, data: Partial<T>) => {
    const db = getFirebaseDb();
    if (!db) {
      // Local/Demo Mode fallback: perform CRUD operations in local React state
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...data } : item))
      );
      toast.success("Updated successfully (Demo mode)");
      return;
    }

    try {
      const cleanData = { ...data } as Record<string, unknown>;
      delete cleanData.id;
      await updateDoc(doc(db, collectionName, id), cleanData as DocumentData);
      toast.success("Updated successfully");
      await fetchItems();
    } catch (e) {
      console.error("Update error:", e);
      toast.error("Failed to update item");
    }
  };

  const remove = async (id: string) => {
    const db = getFirebaseDb();
    if (!db) {
      // Local/Demo Mode fallback: perform CRUD operations in local React state
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Deleted successfully (Demo mode)");
      return;
    }

    try {
      await deleteDoc(doc(db, collectionName, id));
      toast.success("Deleted successfully");
      await fetchItems();
    } catch (e) {
      console.error("Delete error:", e);
      toast.error("Failed to delete item");
    }
  };

  return { items, loading, create, update, remove, refetch: fetchItems };
}
