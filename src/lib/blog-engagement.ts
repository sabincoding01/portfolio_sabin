import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
  orderBy,
  addDoc,
} from "firebase/firestore";
import { COLLECTIONS, getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import type { BlogComment, BlogPost } from "@/types";
import { seedBlogPosts } from "@/data/seed";

const devLikes = new Map<string, number>();
const devVotes = new Set<string>();
const devComments: BlogComment[] = [];

export function getVisitorFingerprint(request: Request): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const ua = request.headers.get("user-agent") ?? "unknown";
  let hash = 0;
  const str = `${ip}:${ua}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `v_${Math.abs(hash)}`;
}

export async function getPostLikes(slug: string): Promise<number> {
  const db = getFirebaseDb();
  if (!isFirebaseConfigured() || !db) {
    const seed = seedBlogPosts.find((p) => p.slug === slug);
    return devLikes.get(slug) ?? seed?.likes ?? 0;
  }

  const posts = await getDocs(
    query(collection(db, COLLECTIONS.blogPosts), where("slug", "==", slug)),
  );
  const post = posts.docs[0]?.data() as BlogPost | undefined;
  return post?.likes ?? 0;
}

export async function likePost(
  slug: string,
  fingerprint: string,
): Promise<{ likes: number; alreadyLiked: boolean }> {
  const db = getFirebaseDb();
  if (!isFirebaseConfigured() || !db) {
    const voteKey = `${slug}:${fingerprint}`;
    if (devVotes.has(voteKey)) {
      return { likes: devLikes.get(slug) ?? 0, alreadyLiked: true };
    }
    devVotes.add(voteKey);
    const next = (devLikes.get(slug) ?? seedBlogPosts.find((p) => p.slug === slug)?.likes ?? 0) + 1;
    devLikes.set(slug, next);
    return { likes: next, alreadyLiked: false };
  }

  const voteId = `${slug}_${fingerprint}`;
  const voteRef = doc(db, COLLECTIONS.blogLikeVotes, voteId);
  const existing = await getDoc(voteRef);
  if (existing.exists()) {
    const likes = await getPostLikes(slug);
    return { likes, alreadyLiked: true };
  }

  const postsSnap = await getDocs(
    query(collection(db, COLLECTIONS.blogPosts), where("slug", "==", slug)),
  );
  const postDoc = postsSnap.docs[0];
  if (!postDoc) {
    throw new Error("Post not found");
  }

  await setDoc(voteRef, { slug, fingerprint, createdAt: new Date().toISOString() });
  await updateDoc(postDoc.ref, { likes: increment(1) });

  const likes = await getPostLikes(slug);
  return { likes, alreadyLiked: false };
}

export async function getComments(slug: string): Promise<BlogComment[]> {
  const db = getFirebaseDb();
  if (!isFirebaseConfigured() || !db) {
    return devComments
      .filter((c) => c.postSlug === slug)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  try {
    const q = query(
      collection(db, COLLECTIONS.blogComments),
      where("postSlug", "==", slug),
      orderBy("createdAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as BlogComment);
  } catch {
    const snap = await getDocs(
      query(collection(db, COLLECTIONS.blogComments), where("postSlug", "==", slug)),
    );
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as BlogComment);
  }
}

export async function addComment(
  slug: string,
  name: string,
  message: string,
): Promise<BlogComment> {
  const entry: Omit<BlogComment, "id"> = {
    postSlug: slug,
    name,
    message,
    createdAt: new Date().toISOString(),
  };

  const db = getFirebaseDb();
  if (!isFirebaseConfigured() || !db) {
    const comment: BlogComment = { id: `dev_${Date.now()}`, ...entry };
    devComments.unshift(comment);
    return comment;
  }

  const ref = await addDoc(collection(db, COLLECTIONS.blogComments), entry);
  return { id: ref.id, ...entry };
}
