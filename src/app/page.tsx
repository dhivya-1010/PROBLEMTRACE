"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  Menu,
  X,
  Bell,
  Search,
  PlusSquare,
  Sparkles,
  Network,
  LogOut
} from "lucide-react";
import { mockStories } from "@/data/mockData";
import { PostItem, UserProfile, UserRecord } from "@/types";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import {
  apiCreateComment,
  apiCreatePost,
  apiDeleteComment,
  apiDeletePost,
  apiFollowUser,
  apiGetPosts,
  apiGetUser,
  apiGetUsers,
  apiLikePost,
  apiRemoveBookmark,
  apiSaveBookmark,
  apiUnfollowUser,
  apiUnlikePost,
  apiUpdateComment,
  apiUpdatePost,
  apiUpdateUser,
} from "@/lib/api/client";
import { DevUserSwitcher } from "@/components/dev/DevUserSwitcher";
import { PublicLandingPage } from "@/components/landing/PublicLandingPage";

// Layout components
import { LeftSidebar } from "@/components/layout/LeftSidebar";
import { RightSidebar } from "@/components/layout/RightSidebar";

// Feed components
import { StoriesBar } from "@/components/feed/StoriesBar";
import { CreatePostComposer } from "@/components/feed/CreatePostComposer";
import { CreatePostModal, PostFormPayload } from "@/components/feed/CreatePostModal";
import { PostCard } from "@/components/feed/PostCard";
import { ExpressInterestModal } from "@/components/feed/ExpressInterestModal";

// Views
import { ExploreGrid } from "@/components/explore/ExploreGrid";
import { ProblemsView } from "@/components/problems/ProblemsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { CdevView } from "@/components/cdev/CdevView";
import { LineageView } from "@/components/lineage/LineageView";
import { ProjectsView } from "@/components/projects/ProjectsView";
import { EvidenceView } from "@/components/evidence/EvidenceView";
import { ShowcaseView } from "@/components/showcase/ShowcaseView";
import { MessagesView } from "@/components/messages/MessagesView";
import { NotificationsDrawer } from "@/components/notifications/NotificationsDrawer";
import { AdminView } from "@/components/admin/AdminView";
import { SettingsView } from "@/components/settings/SettingsView";

const EMPTY_PROFILE: UserProfile = {
  id: "",
  userCode: "",
  name: "Loading Researcher...",
  handle: "@researcher",
  avatar:
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80",
  role: "Research Contributor",
  institution: "PROBLEMTRACE Commons",
  bio: "",
  location: "Global Commons",
  github: "",
  linkedin: "",
  skills: [],
  followersCount: 0,
  followingCount: 0,
  problemsCount: 0,
  projectsCount: 0,
  solutionsCount: 0,
};

function MainApp() {
  const { showToast } = useToast();
  const router = useRouter();
  const {
    profile: authProfile,
    isLoading: authLoading,
    isAuthenticated,
    signOut,
    refreshProfile,
  } = useAuth();

  const requireAuth = (actionLabel: string): boolean => {
    if (isAuthenticated) return true;
    showToast(`Please sign in to ${actionLabel}`, "info");
    router.push("/login");
    return false;
  };

  // Navigation State (synced with browser history for Back button support)
  const [activeView, setActiveViewState] = useState<string>("home");
  const setActiveView = (nextView: string) => {
    setActiveViewState(nextView);
    if (typeof window !== "undefined") {
      const targetUrl =
        nextView === "home" ? "/" : `/?view=${encodeURIComponent(nextView)}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState({ view: nextView }, "", targetUrl);
      }
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initialView = params.get("view") || "home";
    if (initialView !== "home") {
      setActiveViewState(initialView);
    }
    window.history.replaceState(
      { view: initialView },
      "",
      window.location.pathname + window.location.search
    );

    const handlePopState = (event: PopStateEvent) => {
      const stateView = (event.state as { view?: string } | null)?.view;
      const urlView = new URLSearchParams(window.location.search).get("view");
      const target = stateView || urlView || "home";
      setActiveViewState(target);
      if (target === "profile") {
        setViewedProfile(null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedExploreTag, setSelectedExploreTag] = useState<string>("");

  // Sidebar expand state (Click-to-expand, click-outside-to-shrink)
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      setViewedProfile(null);
      showToast("Signed out", "info");
      router.push("/login");
    } finally {
      setIsSigningOut(false);
    }
  };
  const sidebarContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (
        sidebarContainerRef.current &&
        !sidebarContainerRef.current.contains(e.target as Node)
      ) {
        setIsSidebarExpanded(false);
      }
    };
    document.addEventListener("mousedown", handleGlobalClick);
    return () => document.removeEventListener("mousedown", handleGlobalClick);
  }, []);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [interestPost, setInterestPost] = useState<PostItem | null>(null);

  // User Profile & Posts State (Backed by JSON API)
  const [allUsers, setAllUsers] = useState<UserRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Load users & hydrated posts from JSON API routes
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        setIsLoadingData(true);
        const [users, loadedPosts] = await Promise.all([
          apiGetUsers(),
          apiGetPosts(authProfile?.id),
        ]);
        if (!active) return;
        setAllUsers(users);
        setPosts(loadedPosts);
      } catch (err) {
        console.error("Failed to load data from API:", err);
        if (active) {
          showToast("Could not load data from JSON storage API", "error");
        }
      } finally {
        if (active) setIsLoadingData(false);
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [showToast]);

  // Sync authenticated Supabase profile into active profile when logged in, and clear on logout
  useEffect(() => {
    if (isAuthenticated && authProfile) {
      setProfile(authProfile);
    } else if (!isAuthenticated) {
      setViewedProfile(null);
      setProfile((prev) => ({
        ...prev,
        id: "",
        userCode: undefined,
        name: "Guest Researcher",
        displayName: "Guest Researcher",
        username: "guest",
        handle: "@guest",
        followersCount: 0,
        followingCount: 0,
      }));
    }
  }, [isAuthenticated, authProfile]);

  // Switch active development user
  const handleSwitchUser = async (userId: string) => {
    try {
      setIsLoadingData(true);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("problemtrace_dev_active_user_id", userId);
      }
      const nextUser = await apiGetUser(userId);
      setProfile(nextUser);
      setViewedProfile(null);
      const loadedPosts = await apiGetPosts(nextUser.id);
      setPosts(loadedPosts);
      showToast(`Switched dev user to ${nextUser.name} (${nextUser.handle})`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to switch user", "error");
    } finally {
      setIsLoadingData(false);
    }
  };

  // Open own or another user's profile
  const handleViewProfile = async (targetUserId: string) => {
    if (!targetUserId || targetUserId === profile.id) {
      setViewedProfile(null);
      setActiveView("profile");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    try {
      const target = await apiGetUser(targetUserId, profile.id);
      setViewedProfile(target);
      setActiveView("profile");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not load user profile", "error");
    }
  };

  // Follow / unfollow from ProfileView (optimistic + rollback)
  const isTogglingFollowRef = useRef(false);
  const handleToggleFollowViewedProfile = async () => {
    if (!requireAuth("follow researchers")) return;
    if (!profile.id || !viewedProfile?.id || isTogglingFollowRef.current) return;
    isTogglingFollowRef.current = true;
    const wasFollowing = Boolean(viewedProfile.isFollowing);
    const prevFollowers = viewedProfile.followersCount;
    const prevFollowing = profile.followingCount;

    setViewedProfile((prev) =>
      prev
        ? {
            ...prev,
            isFollowing: !wasFollowing,
            followersCount: Math.max(0, prevFollowers + (wasFollowing ? -1 : 1)),
          }
        : null
    );
    setProfile((prev) => ({
      ...prev,
      followingCount: Math.max(0, prevFollowing + (wasFollowing ? -1 : 1)),
    }));

    try {
      const res = wasFollowing
        ? await apiUnfollowUser(viewedProfile.id, profile.id)
        : await apiFollowUser(viewedProfile.id, profile.id);

      setViewedProfile((prev) =>
        prev
          ? {
            ...prev,
            isFollowing: !wasFollowing,
            followersCount: res.followersCount,
          }
          : null
      );
      setProfile((prev) => ({
        ...prev,
        followingCount: res.followingCount,
      }));
      showToast(
        !wasFollowing
          ? `Following ${viewedProfile.name}`
          : `Unfollowed ${viewedProfile.name}`,
        "info"
      );
    } catch (err) {
      setViewedProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: wasFollowing,
              followersCount: prevFollowers,
            }
          : null
      );
      setProfile((prev) => ({
        ...prev,
        followingCount: prevFollowing,
      }));
      showToast(err instanceof Error ? err.message : "Follow action failed", "error");
    } finally {
      isTogglingFollowRef.current = false;
    }
  };

  // Save profile changes via PATCH /api/users/[id]
  const handleSaveProfile = async (updated: UserProfile) => {
    if (!requireAuth("edit your profile")) return;
    if (!profile.id) {
      showToast("No active user profile loaded", "error");
      return;
    }
    const savedUser = await apiUpdateUser(profile.id, updated);
    setProfile(savedUser);
    await refreshProfile();
  };

  // Add new post via POST /api/posts
  const handleAddPost = async (payload: PostFormPayload) => {
    if (!profile.id) {
      throw new Error("Active user profile is required to create a post");
    }
    const created = await apiCreatePost({
      ...payload,
      authorId: profile.id,
    });
    setPosts((prev) => [created, ...prev]);
    setProfile((prev) => ({
      ...prev,
      problemsCount: (prev.problemsCount || 0) + 1,
    }));
    showToast("Problem post published!", "success");
  };

  // Update existing post via PATCH /api/posts/[id]
  const handleUpdatePost = async (postId: string, payload: PostFormPayload) => {
    const updated = await apiUpdatePost(postId, {
      ...payload,
      viewerUserId: profile.id || undefined,
    });
    setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    showToast("Problem post updated!", "success");
  };

  // Delete post via DELETE /api/posts/[id]
  const handleDeletePost = async (postId: string) => {
    try {
      const target = posts.find((p) => p.id === postId);
      await apiDeletePost(postId, profile.id || "");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (target && target.authorId === profile.id) {
        setProfile((prev) => ({
          ...prev,
          problemsCount: Math.max(0, (prev.problemsCount || 0) - 1),
        }));
      }
      showToast("Problem post deleted", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete post", "error");
    }
  };

  // Toggle Like via POST /api/likes or DELETE /api/likes
  const handleToggleLike = async (postId: string) => {
    if (!requireAuth("like posts")) return;
    if (!profile.id) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const wasLiked = target.isLiked;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
            ...p,
            isLiked: !wasLiked,
            likesCount: !wasLiked
              ? p.likesCount + 1
              : Math.max(0, p.likesCount - 1),
          }
          : p
      )
    );

    try {
      const result = wasLiked
        ? await apiUnlikePost(postId, profile.id)
        : await apiLikePost(postId, profile.id);

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, isLiked: !wasLiked, likesCount: result.likesCount }
            : p
        )
      );
    } catch (err) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, isLiked: wasLiked, likesCount: target.likesCount }
            : p
        )
      );
      showToast(err instanceof Error ? err.message : "Failed to update like", "error");
    }
  };

  // Toggle Bookmark via POST /api/bookmarks or DELETE /api/bookmarks
  const handleToggleSave = async (postId: string) => {
    if (!requireAuth("bookmark posts")) return;
    if (!profile.id) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const wasSaved = target.isSaved;
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isSaved: !wasSaved } : p))
    );

    try {
      if (wasSaved) {
        await apiRemoveBookmark(postId, profile.id);
      } else {
        await apiSaveBookmark(postId, profile.id);
      }
      showToast(
        !wasSaved ? "Saved to your research notebook" : "Removed from saved",
        "info"
      );
    } catch (err) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isSaved: wasSaved } : p))
      );
      showToast(err instanceof Error ? err.message : "Failed to update bookmark", "error");
    }
  };

  // Add Comment via POST /api/comments
  const handleAddComment = async (postId: string, commentText: string) => {
    if (!requireAuth("comment on posts")) return;
    if (!profile.id) {
      throw new Error("Active user profile is required to comment");
    }
    const created = await apiCreateComment({
      postId,
      authorId: profile.id,
      text: commentText,
    });
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
            ...p,
            comments: [created, ...p.comments],
            commentsCount: p.comments.length + 1,
          }
          : p
      )
    );
  };

  // Edit Comment via PATCH /api/comments/[id]
  const handleEditComment = async (
    postId: string,
    commentId: string,
    commentText: string
  ) => {
    try {
      const updated = await apiUpdateComment(commentId, { text: commentText });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId ? updated : c
              ),
            }
            : p
        )
      );
      showToast("Comment updated", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update comment", "error");
    }
  };

  // Delete Comment via DELETE /api/comments/[id]
  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      await apiDeleteComment(commentId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
              ...p,
              comments: p.comments.filter((c) => c.id !== commentId),
              commentsCount: Math.max(0, p.comments.length - 1),
            }
            : p
        )
      );
      showToast("Comment deleted", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete comment", "error");
    }
  };

  const openCreateModal = () => {
    if (!requireAuth("create a problem post")) return;
    setEditingPost(null);
    setIsCreateOpen(true);
  };

  const openEditModal = (post: PostItem) => {
    setEditingPost(post);
    setIsCreateOpen(true);
  };

  const isFeedView = activeView === "home";

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center shadow-sm">
            <Network className="w-5 h-5 animate-pulse" />
          </div>
          <p className="text-xs font-semibold tracking-wider uppercase text-slate-500">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PublicLandingPage />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* Desktop Floating Left Sidebar Spacer (Expands on click & smoothly moves content) */}
      <div
        ref={sidebarContainerRef}
        onClick={() => setIsSidebarExpanded(true)}
        className={`hidden lg:block shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${isSidebarExpanded ? "w-[264px]" : "w-20"
          }`}
      >
        <LeftSidebar
          activeView={activeView}
          setActiveView={(v) => {
            if (v === "profile") {
              setViewedProfile(null);
            }
            setActiveView(v);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          openCreateModal={openCreateModal}
          profile={profile}
          isExpanded={isSidebarExpanded}
          onToggleExpand={() => setIsSidebarExpanded((prev) => !prev)}
          isAuthenticated={isAuthenticated}
          isSigningOut={isSigningOut}
          onSignIn={() => router.push("/login")}
          onSignOut={handleSignOut}
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between shadow-2xs">
        <div
          onClick={() => setActiveView("home")}
          className="flex items-center gap-2 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-teal-400 flex items-center justify-center">
            <Network className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold tracking-[0.16em] text-slate-900">
            PROBLEMTRACE
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={openCreateModal}
            className="p-1.5 text-slate-700 hover:text-slate-900"
          >
            <PlusSquare className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveView("notifications")}
            className="p-1.5 text-slate-700 hover:text-slate-900 relative"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal-500" />
          </button>
          {isAuthenticated && (
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 text-rose-600 hover:text-rose-700 disabled:opacity-50"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-700 hover:text-slate-900"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto space-y-2 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Navigation
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {[
              { id: "home", label: "Home Feed" },
              { id: "explore", label: "Explore Discovery" },
              { id: "problems", label: "Problem Explorer" },
              { id: "projects", label: "My Projects" },
              { id: "cdev", label: "CDEV Analysis" },
              { id: "solutions", label: "Solution Lineage" },
              { id: "evidence", label: "Evidence Validation" },
              { id: "showcase", label: "Public Showcase" },
              { id: "messages", label: "Messages" },
              { id: "notifications", label: "Notifications" },
              { id: "profile", label: "My Profile" },
              { id: "settings", label: "Settings" },
              { id: "admin", label: "Admin Console" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition ${activeView === item.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-slate-100"
                  }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex justify-center w-full min-w-0 pt-16 lg:pt-0 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]">
        <main
          className={`w-full px-4 sm:px-6 lg:px-8 py-6 min-w-0 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${isFeedView
            ? "max-w-xl xl:max-w-2xl 2xl:max-w-2xl"
            : "max-w-6xl 2xl:max-w-7xl"
            }`}
        >
          {/* VIEW: HOME (Social Feed) */}
          {activeView === "home" && (
            <div className="w-full space-y-6">
              {/* Community Stories */}
              <StoriesBar
                stories={mockStories}
                profile={profile}
                openCreateModal={openCreateModal}
                onNavigateAction={(v) => {
                  setActiveView(v);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />

              {/* Inline Composer */}
              <CreatePostComposer
                profile={profile}
                onClick={openCreateModal}
              />

              {/* Feed Stream */}
              <div className="space-y-6">
                {isLoadingData ? (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center text-xs text-slate-500">
                    Loading problem feed...
                  </div>
                ) : posts.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center text-xs text-slate-500">
                    No problem posts yet. Click &quot;Create Post&quot; to publish the first one.
                  </div>
                ) : (
                  posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onExpressInterest={(p) => setInterestPost(p)}
                      onNavigateAction={(v) => {
                        setActiveView(v);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      onToggleLike={handleToggleLike}
                      onToggleSave={handleToggleSave}
                      onAddComment={handleAddComment}
                      onEditPost={openEditModal}
                      onDeletePost={handleDeletePost}
                      onEditComment={handleEditComment}
                      onDeleteComment={handleDeleteComment}
                      onViewProfile={handleViewProfile}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {/* VIEW: EXPLORE */}
          {activeView === "explore" && (
            <ExploreGrid
              posts={posts}
              viewerUserId={profile.id}
              onExpressInterest={(p) => setInterestPost(p)}
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onAddComment={handleAddComment}
              onEditComment={handleEditComment}
              onDeleteComment={handleDeleteComment}
              onEditPost={openEditModal}
              onDeletePost={handleDeletePost}
              onViewProfile={handleViewProfile}
            />
          )}

          {/* VIEW: PROBLEMS */}
          {activeView === "problems" && (
            <ProblemsView
              posts={posts}
              onOpenCreate={openCreateModal}
              onExpressInterest={(p) => setInterestPost(p)}
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              initialTag={selectedExploreTag}
            />
          )}

          {/* VIEW: CDEV ANALYSIS */}
          {activeView === "cdev" && (
            <CdevView
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: SOLUTION LINEAGE */}
          {activeView === "solutions" && (
            <LineageView
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: PROJECTS */}
          {activeView === "projects" && (
            <ProjectsView
              profile={profile}
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: EVIDENCE */}
          {activeView === "evidence" && (
            <EvidenceView
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: SHOWCASE */}
          {activeView === "showcase" && (
            <ShowcaseView
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: MESSAGES */}
          {activeView === "messages" && <MessagesView profile={profile} />}

          {/* VIEW: NOTIFICATIONS */}
          {activeView === "notifications" && (
            <NotificationsDrawer
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: SAVED */}
          {activeView === "saved" && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                <h1 className="text-xl font-bold text-slate-900">
                  Saved Research & Historical Solutions
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Bookmarked problems and verified prior art for your reference
                </p>
              </div>

              <div className="space-y-6">
                {posts.filter((p) => p.isSaved).length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
                    <p className="text-sm font-semibold">No saved problem briefs yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click the bookmark icon on any problem brief in your feed to save it here.
                    </p>
                  </div>
                ) : (
                  posts
                    .filter((p) => p.isSaved)
                    .map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        onExpressInterest={(p) => setInterestPost(p)}
                        onNavigateAction={(v) => {
                          setActiveView(v);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        onToggleLike={handleToggleLike}
                        onToggleSave={handleToggleSave}
                        onAddComment={handleAddComment}
                        onEditPost={openEditModal}
                        onDeletePost={handleDeletePost}
                        onEditComment={handleEditComment}
                        onDeleteComment={handleDeleteComment}
                      />
                    ))
                )}
              </div>
            </div>
          )}

          {/* VIEW: PROFILE */}
          {activeView === "profile" && (
            <ProfileView
              profile={viewedProfile || profile}
              posts={posts}
              onSaveProfile={handleSaveProfile}
              onSelectPost={(p) => setInterestPost(p)}
              onNavigateAction={(v) => {
                setViewedProfile(null);
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              isOwnProfile={!viewedProfile || viewedProfile.id === profile.id}
              onToggleFollow={handleToggleFollowViewedProfile}
              onViewProfile={handleViewProfile}
            />
          )}

          {/* VIEW: SETTINGS */}
          {activeView === "settings" && (
            <SettingsView
              profile={profile}
              onSaveProfile={handleSaveProfile}
              onNavigateAction={(v) => {
                setActiveView(v);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {/* VIEW: ADMIN */}
          {activeView === "admin" && <AdminView />}
        </main>

        {/* Desktop Right Sidebar (Only on Home Feed view for authentic 3-column social experience) */}
        {isFeedView && (
          <RightSidebar
            profile={profile}
            setActiveView={(v) => {
              setActiveView(v);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSelectTag={(tag) => {
              setSelectedExploreTag(tag);
              setActiveView("problems");
            }}
            onViewProfile={handleViewProfile}
            onFollowChange={(_targetId, isNowFollowing) => {
              setProfile((prev) => ({
                ...prev,
                followingCount: Math.max(
                  0,
                  (prev.followingCount || 0) + (isNowFollowing ? 1 : -1)
                ),
              }));
            }}
          />
        )}
      </div>

      {/* Development-only User Switcher (hidden when authenticated or in production) */}
      {process.env.NODE_ENV !== "production" && !isAuthenticated && (
        <DevUserSwitcher
          users={allUsers}
          activeUserId={profile.id || ""}
          onSwitchUser={handleSwitchUser}
        />
      )}

      {/* Global Modals */}
      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingPost(null);
        }}
        profile={profile}
        onAddPost={handleAddPost}
        editingPost={editingPost}
        onUpdatePost={handleUpdatePost}
      />

      <ExpressInterestModal
        post={interestPost}
        onClose={() => setInterestPost(null)}
      />
    </div>
  );
}

export default function Home() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
