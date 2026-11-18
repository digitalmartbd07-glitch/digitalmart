"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  createHomeRow,
  loadContent,
  normalizeContent,
  saveContent,
  seedContent,
  type BlogPost,
  type CommentItem,
  type CommentStatus,
  type ContentState,
  type CustomerQuestion,
  type FaqItem,
  type HomeRow,
  type HomeRowType,
  type Offer,
  type ProductReview,
  type SitePage,
  type TeamMember,
} from "@/lib/content";

type SyncStatus = "local" | "synced" | "error";

type PullResult = "local" | "empty" | "synced" | "error";

type ContentValue = ContentState & {
  mounted: boolean;
  syncStatus: SyncStatus;
  moveRow: (id: string, direction: -1 | 1) => void;
  toggleRow: (id: string) => void;
  deleteRow: (id: string) => void;
  addRow: (type: HomeRowType) => void;
  updateRow: (id: string, patch: Record<string, unknown>) => void;
  replaceRows: (rows: HomeRow[]) => void;
  savePage: (page: SitePage) => void;
  deletePage: (id: string) => void;
  savePost: (post: BlogPost) => void;
  deletePost: (id: string) => void;
  saveFaq: (faq: FaqItem) => void;
  deleteFaq: (id: string) => void;
  saveOffer: (offer: Offer) => void;
  deleteOffer: (id: string) => void;
  saveTeamMember: (member: TeamMember) => void;
  deleteTeamMember: (id: string) => void;
  moveTeamMember: (id: string, direction: -1 | 1) => void;
  setCommentStatus: (id: string, status: CommentStatus) => void;
  deleteComment: (id: string) => void;
  setReviewStatus: (id: string, status: CommentStatus) => void;
  deleteReview: (id: string) => void;
  answerQuestion: (id: string, answer: string) => void;
  deleteQuestion: (id: string) => void;
  resetContent: () => void;
};

const ContentContext = createContext<ContentValue | null>(null);



export function ContentProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<ContentState>(() => seedContent());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");

  const stateRef = useRef<ContentState>(state);
  const syncReadyRef = useRef(false);
  const lastPushedAtRef = useRef<string | null>(null);
  const lastAppliedAtRef = useRef<string | null>(null);
  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingPushRef = useRef<ContentState | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- content lives in browser localStorage, load after hydration
    setState(loadContent());
    setMounted(true);
  }, []);

  const pull = useCallback(async (): Promise<PullResult> => {
    try {
      const response = await fetch("/api/content", { cache: "no-store" });
      const body = (await response.json()) as {
        configured: boolean;
        data?: unknown;
        updatedAt?: string | null;
        error?: string;
      };
      if (!body.configured) {
        setSyncStatus("local");
        return "local";
      }
      if (body.error) {
        setSyncStatus("error");
        return "error";
      }
      setSyncStatus("synced");
      if (!body.updatedAt) return "empty";
      if (body.updatedAt !== lastPushedAtRef.current && body.updatedAt !== lastAppliedAtRef.current) {
        lastAppliedAtRef.current = body.updatedAt;
        if (body.data) {
          const remote = normalizeContent(body.data as Partial<ContentState>);
          saveContent(remote);
          setState(remote);
        }
      }
      return "synced";
    } catch {
      setSyncStatus("error");
      return "error";
    }
  }, []);

  const pushNow = useCallback(async (next: ContentState) => {
    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: next }),
      });
      const body = (await response.json()) as { configured: boolean; ok?: boolean; updatedAt?: string };
      if (!body.configured) {
        setSyncStatus("local");
        return;
      }
      if (body.ok && body.updatedAt) {
        lastPushedAtRef.current = body.updatedAt;
        setSyncStatus("synced");
      } else {
        setSyncStatus("error");
      }
    } catch {
      setSyncStatus("error");
    }
  }, []);

  const flushPush = useCallback(() => {
    const next = pendingPushRef.current;
    pendingPushRef.current = null;
    if (next) void pushNow(next);
  }, [pushNow]);

  const schedulePush = useCallback(
    (next: ContentState) => {
      if (!syncReadyRef.current) return;
      pendingPushRef.current = next;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      pushTimerRef.current = setTimeout(flushPush, 600);
    },
    [flushPush]
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const status = await pull();
      if (cancelled) return;
      if (status === "empty") {
        await pushNow(stateRef.current);
      }
      syncReadyRef.current = true;
      pollTimerRef.current = setInterval(() => {
        void pull();
      }, 3000);
    })();
    return () => {
      cancelled = true;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [pull, pushNow]);

  useEffect(() => {
    stateRef.current = state;
    saveContent(state);
  }, [state]);

  const mutate = useCallback(
    (updater: (previous: ContentState) => ContentState) => {
      const previous = stateRef.current;
      const next = updater(previous);
      if (next === previous) return;
      stateRef.current = next;
      setState(next);
      schedulePush(next);
    },
    [schedulePush]
  );

  const moveRow = useCallback(
    (id: string, direction: -1 | 1) => {
      mutate((previous) => {
        const index = previous.rows.findIndex((row) => row.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= previous.rows.length) return previous;
        const rows = [...previous.rows];
        [rows[index], rows[target]] = [rows[target], rows[index]];
        return { ...previous, rows };
      });
    },
    [mutate]
  );

  const toggleRow = useCallback(
    (id: string) =>
      mutate((previous) => ({
        ...previous,
        rows: previous.rows.map((row) => (row.id === id ? { ...row, visible: !row.visible } : row)),
      })),
    [mutate]
  );

  const deleteRow = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, rows: previous.rows.filter((row) => row.id !== id) })),
    [mutate]
  );

  const addRow = useCallback(
    (type: HomeRowType) => mutate((previous) => ({ ...previous, rows: [...previous.rows, createHomeRow(type)] })),
    [mutate]
  );

  const updateRow = useCallback(
    (id: string, patch: Record<string, unknown>) =>
      mutate((previous) => ({
        ...previous,
        rows: previous.rows.map((row) => (row.id === id ? ({ ...row, ...patch } as HomeRow) : row)),
      })),
    [mutate]
  );

  const replaceRows = useCallback(
    (rows: HomeRow[]) => mutate((previous) => ({ ...previous, rows })),
    [mutate]
  );

  const savePage = useCallback(
    (page: SitePage) =>
      mutate((previous) => {
        const exists = previous.pages.some((item) => item.id === page.id);
        return {
          ...previous,
          pages: exists
            ? previous.pages.map((item) => (item.id === page.id ? page : item))
            : [...previous.pages, page],
        };
      }),
    [mutate]
  );

  const deletePage = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, pages: previous.pages.filter((page) => page.id !== id) })),
    [mutate]
  );

  const savePost = useCallback(
    (post: BlogPost) =>
      mutate((previous) => {
        const exists = previous.posts.some((item) => item.id === post.id);
        return {
          ...previous,
          posts: exists ? previous.posts.map((item) => (item.id === post.id ? post : item)) : [post, ...previous.posts],
        };
      }),
    [mutate]
  );

  const deletePost = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, posts: previous.posts.filter((post) => post.id !== id) })),
    [mutate]
  );

  const saveFaq = useCallback(
    (faq: FaqItem) =>
      mutate((previous) => {
        const exists = previous.faqs.some((item) => item.id === faq.id);
        return {
          ...previous,
          faqs: exists ? previous.faqs.map((item) => (item.id === faq.id ? faq : item)) : [...previous.faqs, faq],
        };
      }),
    [mutate]
  );

  const deleteFaq = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, faqs: previous.faqs.filter((faq) => faq.id !== id) })),
    [mutate]
  );

  const saveOffer = useCallback(
    (offer: Offer) =>
      mutate((previous) => {
        const exists = previous.offers.some((item) => item.id === offer.id);
        return {
          ...previous,
          offers: exists
            ? previous.offers.map((item) => (item.id === offer.id ? offer : item))
            : [...previous.offers, offer],
        };
      }),
    [mutate]
  );

  const deleteOffer = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, offers: previous.offers.filter((offer) => offer.id !== id) })),
    [mutate]
  );

  const saveTeamMember = useCallback(
    (member: TeamMember) =>
      mutate((previous) => {
        const exists = previous.team.some((item) => item.id === member.id);
        return {
          ...previous,
          team: exists
            ? previous.team.map((item) => (item.id === member.id ? member : item))
            : [...previous.team, member],
        };
      }),
    [mutate]
  );

  const deleteTeamMember = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, team: previous.team.filter((member) => member.id !== id) })),
    [mutate]
  );

  const moveTeamMember = useCallback(
    (id: string, direction: -1 | 1) => {
      mutate((previous) => {
        const team = [...previous.team].sort((a, b) => a.order - b.order);
        const index = team.findIndex((member) => member.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= team.length) return previous;
        [team[index], team[target]] = [team[target], team[index]];
        return { ...previous, team: team.map((member, order) => ({ ...member, order })) };
      });
    },
    [mutate]
  );

  const setCommentStatus = useCallback(
    (id: string, status: CommentStatus) =>
      mutate((previous) => ({
        ...previous,
        comments: previous.comments.map((comment) => (comment.id === id ? { ...comment, status } : comment)),
      })),
    [mutate]
  );

  const deleteComment = useCallback(
    (id: string) =>
      mutate((previous) => ({ ...previous, comments: previous.comments.filter((comment) => comment.id !== id) })),
    [mutate]
  );

  const setReviewStatus = useCallback(
    (id: string, status: CommentStatus) =>
      mutate((previous) => ({
        ...previous,
        reviews: previous.reviews.map((review) => (review.id === id ? { ...review, status } : review)),
      })),
    [mutate]
  );

  const deleteReview = useCallback(
    (id: string) => mutate((previous) => ({ ...previous, reviews: previous.reviews.filter((review) => review.id !== id) })),
    [mutate]
  );

  const answerQuestion = useCallback(
    (id: string, answer: string) =>
      mutate((previous) => ({
        ...previous,
        questions: previous.questions.map((question) =>
          question.id === id ? { ...question, answer, answered: Boolean(answer.trim()) } : question
        ),
      })),
    [mutate]
  );

  const deleteQuestion = useCallback(
    (id: string) =>
      mutate((previous) => ({ ...previous, questions: previous.questions.filter((question) => question.id !== id) })),
    [mutate]
  );

  const resetContent = useCallback(() => {
    const seeded = seedContent();
    stateRef.current = seeded;
    setState(seeded);
    saveContent(seeded);
    schedulePush(seeded);
  }, [schedulePush]);

  const value = useMemo<ContentValue>(
    () => ({
      ...state,
      mounted,
      syncStatus,
      moveRow,
      toggleRow,
      deleteRow,
      addRow,
      updateRow,
      replaceRows,
      savePage,
      deletePage,
      savePost,
      deletePost,
      saveFaq,
      deleteFaq,
      saveOffer,
      deleteOffer,
      saveTeamMember,
      deleteTeamMember,
      moveTeamMember,
      setCommentStatus,
      deleteComment,
      setReviewStatus,
      deleteReview,
      answerQuestion,
      deleteQuestion,
      resetContent,
    }),
    [
      state,
      mounted,
      syncStatus,
      moveRow,
      toggleRow,
      deleteRow,
      addRow,
      updateRow,
      replaceRows,
      savePage,
      deletePage,
      savePost,
      deletePost,
      saveFaq,
      deleteFaq,
      saveOffer,
      deleteOffer,
      saveTeamMember,
      deleteTeamMember,
      moveTeamMember,
      setCommentStatus,
      deleteComment,
      setReviewStatus,
      deleteReview,
      answerQuestion,
      deleteQuestion,
      resetContent,
    ]
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const context = useContext(ContentContext);
  if (!context) throw new Error("useContent must be used inside ContentProvider");
  return context;
}

export type { CommentItem, CustomerQuestion, ProductReview };
