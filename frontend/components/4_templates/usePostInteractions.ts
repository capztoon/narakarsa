"use client";

import { useState } from "react";
import { setPostReaction, setPostSaved } from "@/services/post.service";

export function usePostInteractions(post: {
  id?: string;
  likes: number;
  dislikes?: number;
  isLiked?: boolean;
  isDisliked?: boolean;
  isSaved?: boolean;
}) {
  const [likes, setLikes] = useState(post.likes);
  const [dislikes, setDislikes] = useState(post.dislikes ?? 0);
  const [reaction, setReaction] = useState<"LIKE" | "DISLIKE" | null>(
    post.isLiked ? "LIKE" : post.isDisliked ? "DISLIKE" : null,
  );
  const [isSaved, setIsSaved] = useState(post.isSaved ?? false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function toggleReaction(next: "LIKE" | "DISLIKE") {
    if (isPending) return;
    if (!post.id) {
      setError("ID postingan tidak tersedia.");
      return;
    }

    const requestedReaction = reaction === next ? null : next;
    setIsPending(true);
    setError("");
    try {
      const result = await setPostReaction(post.id, requestedReaction);
      setLikes(result.likes);
      setDislikes(result.dislikes);
      setReaction(result.reaction);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Reaksi gagal disimpan.",
      );
    } finally {
      setIsPending(false);
    }
  }

  async function toggleSaved() {
    if (isPending) return;
    if (!post.id) {
      setError("ID postingan tidak tersedia.");
      return;
    }

    const nextSaved = !isSaved;
    setIsPending(true);
    setError("");
    try {
      await setPostSaved(post.id, nextSaved);
      setIsSaved(nextSaved);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Status tersimpan gagal diperbarui.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return {
    likes,
    dislikes,
    isLiked: reaction === "LIKE",
    isDisliked: reaction === "DISLIKE",
    isSaved,
    isPending,
    error,
    toggleReaction,
    toggleSaved,
  };
}
