"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  CheckCircle2,
  Sparkles,
  MapPin,
  Send,
  MoreHorizontal,
  ArrowRight,
  Shield,
  Layers,
  ChevronDown,
  Pencil,
  Trash2,
  Check,
  X,
  Link2,
  Flag
} from "lucide-react";
import { PostItem } from "@/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";

interface PostCardProps {
  post: PostItem;
  onExpressInterest: (post: PostItem) => void;
  onNavigateAction: (view: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, commentText: string) => Promise<void> | void;
  onEditPost?: (post: PostItem) => void;
  onDeletePost?: (postId: string) => Promise<void> | void;
  onEditComment?: (postId: string, commentId: string, commentText: string) => Promise<void> | void;
  onDeleteComment?: (postId: string, commentId: string) => Promise<void> | void;
  onViewProfile?: (userId: string) => void;
}

export function PostCard({
  post,
  onExpressInterest,
  onNavigateAction,
  onToggleSave,
  onToggleLike,
  onAddComment,
  onEditPost,
  onDeletePost,
  onEditComment,
  onDeleteComment,
  onViewProfile,
}: PostCardProps) {
  const { user } = useAuth();
  const isPostOwner = Boolean(user?.id && post.authorId === user.id);
  const { showToast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLikedAnimation, setIsLikedAnimation] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const getPostUrl = () =>
    typeof window !== "undefined"
      ? `${window.location.origin}/?post=${post.id}`
      : "";

  const handleCopyLink = async () => {
    setMenuOpen(false);
    const url = getPostUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Post link copied to clipboard", "success");
    } catch {
      showToast("Unable to copy link", "error");
    }
  };

  const handleSharePost = async () => {
    setMenuOpen(false);
    const url = getPostUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: post.title,
          text: post.description.slice(0, 120),
          url,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    await handleCopyLink();
  };

  const handleLike = () => {
    setIsLikedAnimation(true);
    setTimeout(() => setIsLikedAnimation(false), 400);
    onToggleLike(post.id);
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`https://problemtrace.org/problem/${post.id}`);
    }
    showToast("Problem link copied to clipboard!", "success");
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    try {
      await onAddComment(post.id, commentInput.trim());
      setCommentInput("");
      setShowComments(true);
      showToast("Comment published", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to post comment", "error");
    }
  };

  const statusColors = {
    Open: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Exploring: "bg-sky-50 text-sky-700 border-sky-200",
    "In Validation": "bg-amber-50 text-amber-700 border-amber-200",
    Solved: "bg-teal-50 text-teal-800 border-teal-300 font-semibold",
  };

  return (
    <article className="w-full bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all overflow-hidden mb-6">
      {/* Post Header */}
      <div className="p-4 sm:p-5 pb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <button type="button" onClick={() => post.author.id && onViewProfile?.(post.author.id)} aria-label={`View ${post.author.name}'s profile`}>
            <img
              src={post.author.avatar}
              alt={post.author.name}
              className="w-11 h-11 rounded-full object-cover ring-2 ring-slate-100"
            />
            </button>
            {post.author.verified && (
              <div className="absolute -bottom-0.5 -right-0.5 bg-teal-600 text-white p-0.5 rounded-full ring-2 ring-white">
                <CheckCircle2 className="w-2.5 h-2.5 stroke-[3]" />
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => post.author.id && onViewProfile?.(post.author.id)} className="text-sm font-bold text-slate-900 hover:text-teal-700 cursor-pointer transition">
                {post.author.name}
              </button>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-medium">
                {post.author.handle}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 line-clamp-1">
              {post.author.role} · {post.author.institution}
            </p>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
              <span>{post.timestamp}</span>
              {post.location && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-0.5 text-slate-500">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {post.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border ${
              statusColors[post.status] || "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            {post.status}
          </span>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((prev) => !prev)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition"
              aria-label="Post options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-30">
                {isPostOwner ? (
                  <>
                    {onEditPost && (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onEditPost(post);
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                      >
                        <Pencil className="w-3.5 h-3.5 text-slate-500" />
                        <span>Edit Post</span>
                      </button>
                    )}
                    {onDeletePost && (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          setConfirmDeleteOpen(true);
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Post</span>
                      </button>
                    )}
                    <button
                      onClick={handleCopyLink}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Link2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copy Link</span>
                    </button>
                    <button
                      onClick={handleSharePost}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Share2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Share Post</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleSave(post.id);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          post.isSaved ? "fill-teal-600 text-teal-600" : "text-slate-500"
                        }`}
                      />
                      <span>{post.isSaved ? "Unsave Post" : "Save Post"}</span>
                    </button>
                    <button
                      onClick={handleCopyLink}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Link2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copy Link</span>
                    </button>
                    <button
                      onClick={handleSharePost}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Share2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Share Post</span>
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setReportModalOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Report Post</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category & Title */}
      <div className="px-4 sm:px-5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50/80 px-2 py-0.5 rounded-md inline-block mb-1.5">
          {post.category}
        </span>
        <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
          {post.title}
        </h2>
        <div className="text-sm text-slate-700 mt-2 leading-relaxed">
          <p className={isExpanded ? "" : "line-clamp-3"}>{post.description}</p>
          {post.description.length > 180 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 mt-1 inline-block"
            >
              {isExpanded ? "Show less" : "...read more"}
            </button>
          )}
        </div>
      </div>

      {/* Technical Media / Diagram */}
      {post.image && (
        <div className="mt-3.5 relative bg-slate-950 overflow-hidden group">
          <img
            src={post.image}
            alt={post.title}
            className="w-full max-h-[460px] object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
          {post.imageCaption && (
            <div className="p-2.5 bg-slate-900/90 backdrop-blur-xs border-t border-slate-800 text-[11px] text-slate-300 flex items-center justify-between">
              <span className="line-clamp-1 italic">{post.imageCaption}</span>
              <span className="text-[10px] uppercase font-bold text-teal-400 tracking-wider shrink-0 pl-3">
                Verifiable Spec
              </span>
            </div>
          )}
        </div>
      )}

      {/* Constraints Grid */}
      {post.constraints && post.constraints.length > 0 && (
        <div className="px-4 sm:px-5 mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
            <Shield className="w-3.5 h-3.5 text-teal-600" />
            <span>Target Constraints</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {post.constraints.map((c, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-center"
              >
                <span className="text-[10px] text-slate-500 block uppercase font-medium">
                  {c.label}
                </span>
                <span className="text-xs font-bold text-slate-800 block mt-0.5 truncate">
                  {c.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CDEV Match Alert Banner */}
      {post.cdevMatch && (
        <div className="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-teal-300">
                  {post.cdevMatch.score}% CDEV Match Found
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                Prior Art: {post.cdevMatch.reference}
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateAction("cdev")}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shrink-0 transition flex items-center gap-1"
          >
            <span>Review Diff</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Required Skills Tags */}
      {post.skills && post.skills.length > 0 && (
        <div className="px-4 sm:px-5 mt-3 flex flex-wrap gap-1.5">
          {post.skills.map((skill, i) => (
            <span
              key={i}
              className="text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md cursor-pointer transition"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* Social Actions Bar */}
      <div className="px-4 sm:px-5 py-3.5 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Like */}
          <button
            onClick={handleLike}
            className={`flex items-center gap-1.5 text-xs font-semibold transition ${
              post.isLiked
                ? "text-rose-600"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Heart
              className={`w-5 h-5 transition-transform ${
                post.isLiked ? "fill-rose-600 stroke-rose-600 scale-110" : ""
              } ${isLikedAnimation ? "scale-125" : ""}`}
            />
            <span>{post.likesCount}</span>
          </button>

          {/* Comment */}
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{post.comments.length}</span>
          </button>

          {/* Share */}
          <button
            onClick={handleShare}
            className="text-slate-600 hover:text-slate-900 transition"
            title="Share Problem Brief"
          >
            <Share2 className="w-5 h-5" />
          </button>

          {/* Bookmark */}
          <button
            onClick={() => onToggleSave(post.id)}
            className={`transition ${
              post.isSaved
                ? "text-teal-600"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Save for Later"
          >
            <Bookmark
              className={`w-5 h-5 ${
                post.isSaved ? "fill-teal-600 stroke-teal-600" : ""
              }`}
            />
          </button>
        </div>

        {/* Express Interest Primary CTA */}
        <button
          onClick={() => onExpressInterest(post)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#1e3a5f] text-white text-xs font-bold shadow-sm transition hover:shadow"
        >
          <span>Express Interest</span>
          <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
        </button>
      </div>

      {/* Expandable Comments Drawer */}
      {showComments && (
        <div className="px-4 sm:px-5 py-4 bg-slate-50/70 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Technical Feedback ({post.comments.length})</span>
            <button
              onClick={() => setShowComments(false)}
              className="text-slate-400 hover:text-slate-600 text-[11px]"
            >
              Hide comments
            </button>
          </div>

          {/* Existing comments list */}
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {post.comments.length === 0 ? (
              <p className="text-xs text-slate-400 py-2 italic text-center">
                No technical reviews yet. Be the first researcher to contribute.
              </p>
            ) : (
              post.comments.map((comment) => {
                const isEditingThis = editingCommentId === comment.id;
                return (
                  <div
                    key={comment.id}
                    className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <img
                          src={comment.avatar}
                          alt={comment.author}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                        <div>
                          <span className="font-bold text-slate-800">
                            {comment.author}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-1.5">
                            {comment.role}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-slate-400">
                          {comment.timestamp}
                        </span>
                        {onEditComment && !isEditingThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(comment.id);
                              setEditingCommentText(comment.text);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition"
                            title="Edit comment"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        {onDeleteComment && !isEditingThis && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(post.id, comment.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    {isEditingThis ? (
                      <div className="mt-2 pl-8 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!editingCommentText.trim() || !onEditComment) return;
                            await onEditComment(post.id, comment.id, editingCommentText.trim());
                            setEditingCommentId(null);
                          }}
                          className="p-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                          title="Save"
                        >
                          <Check className="w-3 h-3 text-teal-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCommentId(null)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
                          title="Cancel"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-700 mt-1.5 leading-relaxed pl-8">
                        {comment.text}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Add Comment Input */}
          <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Add technical hypothesis, prior art reference, or question..."
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              disabled={!commentInput.trim()}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition"
            >
              <Send className="w-3.5 h-3.5 text-teal-400" />
              <span>Post</span>
            </button>
          </form>
        </div>
      )}
      {/* Delete Confirmation Dialog */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Delete Post?</h3>
            <p className="text-xs text-slate-600">
              This will permanently delete &ldquo;{post.title}&rdquo;. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={isDeleting}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!onDeletePost) return;
                  setIsDeleting(true);
                  try {
                    await onDeletePost(post.id);
                    setConfirmDeleteOpen(false);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Post Dialog */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Report Post</h3>
              <button
                onClick={() => setReportModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Post reporting is not yet connected to a moderation backend. No report was submitted.
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setReportModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

