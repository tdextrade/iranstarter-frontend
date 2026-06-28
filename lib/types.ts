export type ProjectStatus =
  | "draft"
  | "review"
  | "rejected"
  | "live"
  | "successful"
  | "failed";

export type ProjectFaq = {
  question: string;
  answer: string;
};

export type Project = {
  _id: string;
  slug?: string;
  ownerId: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  goalAmountToman: number;
  fundedAmountToman: number;
  daysLeft: number;
  endsAt?: string;
  launchedAt?: string;
  coverImageUrl?: string;
  promoVideoUrl?: string;
  galleryImageUrls?: string[];
  risks?: string;
  faqs?: ProjectFaq[];
  milestones?: ProjectMilestone[];
  currentMilestoneIndex?: number;
  releasedAmountToman?: number;
  rejectionReason?: string;
  status: ProjectStatus;
  currency: "تومان";
  country: "ایران";
  createdAt: string;
};

export type PagedProjects = {
  items: Project[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type ProjectMilestone = {
  _id: string;
  title: string;
  description: string;
  amountToman: number;
  dueDays: number;
  status: "pending" | "in_progress" | "submitted" | "approved";
  submittedUpdateId?: string;
  submittedAt?: string;
  approvedAt?: string;
  approvalCount?: number;
};

export type Reward = {
  _id: string;
  title: string;
  description: string;
  minAmountToman: number;
  deliveryEstimate: string;
  limit?: number;
  claimedCount: number;
};

export type ProjectUpdate = {
  _id: string;
  title: string;
  body: string;
  createdAt: string;
};

export type ProjectComment = {
  _id: string;
  body: string;
  parentId?: string | null;
  editedAt?: string | null;
  deleted?: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    avatar?: string;
  };
};

export type ProjectOwner = {
  id: string;
  fullName: string;
  avatar?: string;
  headline?: string;
};

export type ProjectDetail = Project & {
  backerCount: number;
  rewards: Reward[];
  updates: ProjectUpdate[];
  comments: ProjectComment[];
  owner?: ProjectOwner | null;
};

export type CurrentUser = {
  id: string;
  fullName: string;
  email: string;
  avatar?: string;
  role?: "user" | "admin";
  headline?: string;
  bio?: string;
  website?: string;
  location?: string;
  acceptedTermsVersion?: string | null;
  acceptedTermsAt?: string | null;
  termsAccepted: boolean;
  requiredTermsVersion: string;
};

export type BackedProjectItem = {
  project: {
    _id: string;
    slug?: string;
    title: string;
    summary: string;
    category: string;
    coverImageUrl?: string;
    goalAmountToman: number;
    fundedAmountToman: number;
    daysLeft: number;
    status: ProjectStatus;
  };
  totalAmountToman: number;
  pledgeCount: number;
  lastPledgedAt: string;
};

export type PledgeStatus =
  | "pending"
  | "authorized"
  | "collected"
  | "refunded"
  | "canceled"
  | "failed";

export type MyPledge = {
  _id: string;
  amountToman: number;
  status: PledgeStatus;
  message?: string;
  anonymous?: boolean;
  createdAt: string;
  hasShipping: boolean;
  project: {
    _id: string;
    title: string;
    slug?: string;
    status: ProjectStatus;
    coverImageUrl?: string;
  } | null;
  reward: { title: string; deliveryEstimate: string } | null;
};

export type CreatorProfile = {
  user: {
    id: string;
    fullName: string;
    avatar?: string;
    headline?: string;
    bio?: string;
    website?: string;
    location?: string;
    memberSince: string;
  };
  stats: {
    createdCount: number;
    successfulCount: number;
    backedCount: number;
  };
  projects: Array<{
    _id: string;
    slug?: string;
    title: string;
    summary: string;
    category: string;
    coverImageUrl?: string;
    goalAmountToman: number;
    fundedAmountToman: number;
    status: ProjectStatus;
    daysLeft: number;
  }>;
};

export type ProjectAnalytics = {
  project: {
    _id: string;
    title: string;
    goalAmountToman: number;
    fundedAmountToman: number;
    status: ProjectStatus;
    endsAt?: string;
  };
  totalPledgedToman: number;
  backerCount: number;
  pledgeCount: number;
  averagePledgeToman: number;
  timeline: Array<{ date: string; amount: number; cumulative: number }>;
  rewards: Array<{
    _id: string;
    title: string;
    minAmountToman: number;
    backers: number;
  }>;
};

export type NotificationKind =
  | "comment"
  | "reply"
  | "pledge"
  | "update"
  | "milestone"
  | "project_approved"
  | "project_rejected"
  | "campaign_successful"
  | "campaign_failed";

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  actorName: string;
  actorAvatar?: string;
  projectId?: string;
  projectTitle: string;
  projectSlug?: string;
  read?: boolean;
  createdAt: string;
};

export type NotificationSummary = {
  total: number;
  unread?: number;
  items: NotificationItem[];
};
