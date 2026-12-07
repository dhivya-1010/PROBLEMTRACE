"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  CheckCircle2,
  Sparkles,
  MapPin,
  Send,
  ArrowRight,
  Shield,
  Pencil,
  Trash2,
  Check
} from "lucide-react";
import { PostItem } from "@/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { apiGetRelatedProblems } from "@/lib/api/client";

interface PostDetailModalProps {
  post: PostItem | null;
  onClose: () => void;
  onExpressInterest: (post: PostItem) => void;
  onNavigateAction: (view: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, comment: string) => Promise<void> | void;
  onEditComment?: (postId: string, commentId: string, comment: string) => Promise<void> | void;
  onDeleteComment?: (postId: string, commentId: string) => Promise<void> | void;
  onEditPost?: (post: PostItem) => void;
  onDeletePost?: (postId: string) => Promise<void> | void;
  onViewProfile?: (userId: string) => void;
  onSelectPost?: (post: PostItem) => void;
}

export function PostDetailModal({
  post,
  onClose,
  onExpressInterest,
  onNavigateAction,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onEditPost,
  onDeletePost,
  onViewProfile,
  onSelectPost,
}: PostDetailModalProps) {
  const { user } = useAuth();
  const isPostOwner = Boolean(user?.id && post?.authorId === user.id);
  const { showToast } = useToast();
  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [related, setRelated] = useState<{ post: PostItem; relevanceScore: number; reasons: string[] }[]>([]);

  useEffect(() => {
    let active = true;
    if (!post?.id) {
      setRelated([]);
      return;
    }
    apiGetRelatedProblems(post.id, undefined, 3)
      .then((res) => {
        if (active) setRelated(res.items);
      })
      .catch(() => {
        if (active) setRelated([]);
      });
    return () => {
      active = false;
    };
  }, [post?.id]);

  if (!post) return null;

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    try {
      await onAddComment(post.id, commentInput.trim());
      setCommentInput("");
      showToast("Comment submitted", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit comment", "error");
    }
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`https://problemtrace.org/problem/${post.id}`);
    }
    showToast("Link copied to clipboard", "success");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-5xl h-[88vh] max-h-[780px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-slate-200">
        {/* Left: Image / Technical Diagram Panel */}
        <div className="w-full md:w-3/5 bg-slate-950 flex flex-col justify-center relative overflow-hidden">
          <img
            src={post.image}
            alt={post.title}
            className="w-full h-full object-cover"
          />
          {post.imageCaption && (
            <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent text-[11px] text-slate-300">
              {post.imageCaption}
            </div>
          )}
        </div>

        {/* Right: Instagram-style interactive details & conversation stream */}
        <div className="w-full md:w-2/5 flex flex-col h-full bg-white border-t md:border-t-0 md:border-l border-slate-200">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div
              onClick={() => {
                const targetId = post.author.id || post.authorId;
                if (targetId && onViewProfile) {
                  onClose();
                  onViewProfile(targetId);
                }
              }}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200"
              />
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight group-hover:text-teal-700 transition">
                  {post.author.name}
                </p>
                <p className="text-[11px] text-slate-500">{post.author.handle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {isPostOwner && onEditPost && (
                <button
                  onClick={() => {
                    onClose();
                    onEditPost(post);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                  title="Edit post"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {isPostOwner && onDeletePost && (
                <button
                  onClick={async () => {
                    await onDeletePost(post.id);
                    onClose();
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  title="Delete post"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable details and comments */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Title & Desc */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                {post.category}
              </span>
              <h2 className="text-sm font-bold text-slate-900 mt-1.5 leading-snug">
                {post.title}
              </h2>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                {post.description}
              </p>
            </div>

            {/* Constraints */}
            {post.constraints && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1.5 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-teal-600" /> Hard Constraints
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {post.constraints.map((c, i) => (
                    <div key={i} className="text-[11px]">
                      <span className="text-slate-500 font-medium">{c.label}: </span>
                      <strong className="text-slate-800">{c.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CDEV Match */}
            {post.cdevMatch && (
              <div className="p-2.5 rounded-xl bg-slate-900 text-white flex items-center justify-between text-xs">
                <div>
                  <span className="text-teal-400 font-bold block">
                    {post.cdevMatch.score}% CDEV Match
                  </span>
                  <span className="text-[10px] text-slate-300 truncate block">
                    {post.cdevMatch.reference}
                  </span>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onNavigateAction("cdev");
                  }}
                  className="px-2.5 py-1 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-[11px] transition"
                >
                  Analyze
                </button>
              </div>
            )}

            {/* Related Problems (Keyword-based similarity) */}
            {related.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Related Problems (Keyword Match)
                </span>
                <div className="space-y-1.5">
                  {related.map((item) => (
                    <div
                      key={item.post.id}
                      onClick={() => onSelectPost?.(item.post)}
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-teal-50/60 border border-slate-200/80 cursor-pointer transition"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-teal-700">{item.post.category}</span>
                        <span className="font-semibold text-slate-500">{item.relevanceScore}% match</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 line-clamp-1 mt-0.5">
                        {item.post.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments List */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <span className="text-xs font-bold text-slate-700 block">
                Technical Comments ({post.comments.length})
              </span>
              {post.comments.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No comments yet.</p>
              ) : (
                post.comments.map((c) => {
                  const isEditingThis = editingCommentId === c.id;
                  return (
                    <div key={c.id} className="text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">{c.author}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] text-slate-400">{c.timestamp}</span>
                          {onEditComment && !isEditingThis && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c.id);
                                setEditingCommentText(c.text);
                              }}
                              className="p-0.5 text-slate-400 hover:text-slate-700"
                              title="Edit comment"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                          {onDeleteComment && !isEditingThis && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(post.id, c.id)}
                              className="p-0.5 text-slate-400 hover:text-rose-600"
                              title="Delete comment"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      {isEditingThis ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!editingCommentText.trim() || !onEditComment) return;
                              await onEditComment(post.id, c.id, editingCommentText.trim());
                              setEditingCommentId(null);
                            }}
                            className="p-1 rounded bg-slate-900 text-white"
                          >
                            <Check className="w-3 h-3 text-teal-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCommentId(null)}
                            className="p-1 rounded border border-slate-200 text-slate-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-slate-600">{c.text}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Actions & Composer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => onToggleLike(post.id)}
                  className={`flex items-center gap-1 text-xs font-semibold ${
                    post.isLiked ? "text-rose-600" : "text-slate-600"
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      post.isLiked ? "fill-rose-600 stroke-rose-600" : ""
                    }`}
                  />
                  <span>{post.likesCount}</span>
                </button>
                <button
                  onClick={handleShare}
                  className="text-slate-600 hover:text-slate-900"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onToggleSave(post.id)}
                  className={`${
                    post.isSaved ? "text-teal-600" : "text-slate-600"
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      post.isSaved ? "fill-teal-600 stroke-teal-600" : ""
                    }`}
                  />
                </button>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onExpressInterest(post);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center gap-1"
              >
                <span>Express Interest</span>
                <ArrowRight className="w-3 h-3 text-teal-400" />
              </button>
            </div>

            {/* Comment Form */}
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add technical hypothesis..."
                className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                className="px-3 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-teal-400" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

