// Normalized JSON Storage Record Types

export interface UserRecord {
  id: string;
  userCode: string;
  name: string;
  handle: string;
  displayName?: string;
  username?: string;
  avatar: string;
  role: string;
  institution: string;
  bio: string;
  location: string;
  github: string;
  linkedin: string;
  skills: string[];
  interests?: string[];
  verified: boolean;
  followersCount: number;
  followingCount: number;
  problemsCount: number;
  projectsCount: number;
  solutionsCount: number;
  createdAt: string;
  updatedAt: string;
  isFollowing?: boolean;
}

export interface PostConstraint {
  label: string;
  value: string;
  status?: "ok" | "warn" | "danger";
}

export interface PostCdevMatch {
  score: number;
  reference: string;
  targetId: string;
}

export interface PostRecord {
  id: string;
  problemCode?: string;
  authorId: string;
  category: string;
  status: "Open" | "Exploring" | "In Validation" | "Solved";
  title: string;
  description: string;
  image: string;
  imageCaption?: string;
  skills: string[];
  tags?: string[];
  constraints: PostConstraint[];
  availableResources?: string[];
  environmentalConditions?: string;
  cdevMatch?: PostCdevMatch;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRecord {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

export interface LikeRecord {
  id: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface BookmarkRecord {
  id: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface FollowRecord {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: string;
}

// Hydrated Frontend View Models

export interface UserProfile {
  id?: string;
  userCode?: string;
  displayName?: string;
  username?: string;
  name: string;
  handle: string;
  avatar: string;
  role: string;
  institution: string;
  bio: string;
  location: string;
  github: string;
  linkedin: string;
  skills: string[];
  interests?: string[];
  verified?: boolean;
  isFollowing?: boolean;
  followersCount: number;
  followingCount: number;
  problemsCount: number;
  projectsCount: number;
  solutionsCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CommentItem {
  id: string;
  postId?: string;
  authorId?: string;
  author: string;
  handle: string;
  avatar: string;
  role: string;
  text: string;
  timestamp: string;
  createdAt?: string;
  updatedAt?: string;
  likes: number;
}

export interface PostItem {
  id: string;
  problemCode?: string;
  authorId?: string;
  author: {
    id?: string;
    userCode?: string;
    name: string;
    handle: string;
    role: string;
    institution: string;
    avatar: string;
    verified: boolean;
  };
  timestamp: string;
  createdAt?: string;
  updatedAt?: string;
  category: string;
  status: "Open" | "Exploring" | "In Validation" | "Solved";
  title: string;
  description: string;
  image: string;
  imageCaption?: string;
  skills: string[];
  tags?: string[];
  constraints: PostConstraint[];
  availableResources?: string[];
  environmentalConditions?: string;
  cdevMatch?: PostCdevMatch;
  likesCount: number;
  isLiked: boolean;
  isSaved: boolean;
  commentsCount: number;
  comments: CommentItem[];
  location: string;
}

// Existing UI Domain Types (Unmigrated Prototype Views)

export interface StorySlide {
  title: string;
  subtitle: string;
  image: string;
  description: string;
  stat?: string;
  statLabel?: string;
  actionLabel?: string;
  actionView?: string;
}

export interface StoryItem {
  id: string;
  title: string;
  author: string;
  avatar: string;
  badge: string;
  category: string;
  slides: StorySlide[];
}

export interface BuilderItem {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  role: string;
  institution: string;
  domain: string;
  followers: string;
  isFollowing: boolean;
}

export interface TrendingProblem {
  id: string;
  title: string;
  category: string;
  matches: string;
  postsCount: number;
  tag: string;
}

export interface RecommendedSolution {
  id: string;
  title: string;
  year: string;
  domain: string;
  matchScore: number;
  proofCount: number;
  verifiedBy: string;
}

export interface ConstraintComparison {
  id: string;
  name: string;
  sourceValue: string;
  targetValue: string;
  type: "Compatible" | "Conflicting" | "Missing" | "Unknown";
  note: string;
}

export interface ProofObligation {
  id: string;
  title: string;
  statement: string;
  status: "Verified" | "In Review" | "Pending Evidence";
  assignedTo: string;
  evidenceFile?: string;
  evidenceType?: string;
  testScore?: string;
}
