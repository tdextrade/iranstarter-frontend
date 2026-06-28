"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Key } from "react-aria-components";
import {
  Button,
  Card,
  Checkbox,
  Input,
  Label,
  ListBox,
  Select,
  Separator,
  TextArea,
} from "@heroui/react";
import { getMeClient } from "../../lib/api";
import { withAuthHeaders } from "../../lib/auth";
import { CATEGORY_ITEMS } from "../../lib/categories";
import { TERMS_VERSION } from "../../lib/terms-content";
import NormalizedNumberInput from "../../components/normalized-number-input";

const apiBase =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";

const START_PROJECT_DRAFT_KEY = "iranstarter:start-project:draft:v1";
const START_PROJECT_FILES_DB_NAME = "iranstarter-start-project-draft";
const START_PROJECT_FILES_STORE_NAME = "files";
const START_PROJECT_FILES_KEY = "active";
const PROJECT_SUBMISSION_TIMEOUT_MS = 90_000;
const prohibitedRewardReturnPattern =
  /(?:درصد|سود|بهره|profit|interest|return|roi|[%٪])/iu;
const formatToman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;

type Status = {
  kind: "idle" | "success" | "error";
  message: string;
};

type RewardDraft = {
  id: string;
  title: string;
  description: string;
  minAmountToman: string;
  deliveryEstimate: string;
  limit: string;
};

type MilestoneDraft = {
  id: string;
  title: string;
  description: string;
  amountToman: string;
  dueDays: string;
};

type StartProjectDraft = {
  title: string;
  selectedCategory: string | null;
  goalAmountToman: string;
  daysLeft: string;
  summary: string;
  description: string;
  risks: string;
  confirmTermsAgain: boolean;
  rewards: RewardDraft[];
  milestones: MilestoneDraft[];
  savedAt: string;
};

type StartProjectFileDraft = {
  coverImage: File | null;
  promoVideo: File | null;
  galleryImages: File[];
  savedAt: string;
};

const categories = CATEGORY_ITEMS;

const createEmptyReward = (): RewardDraft => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  minAmountToman: "",
  deliveryEstimate: "",
  limit: "",
});

const createEmptyMilestone = (): MilestoneDraft => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  amountToman: "",
  dueDays: "",
});

const isString = (value: unknown): value is string => typeof value === "string";

const hasRewardContent = (reward: RewardDraft) =>
  Boolean(
    reward.title.trim() ||
      reward.description.trim() ||
      reward.minAmountToman.trim() ||
      reward.deliveryEstimate.trim() ||
      reward.limit.trim(),
  );

const hasProhibitedRewardReturn = (
  reward: Pick<RewardDraft, "title" | "description" | "deliveryEstimate">,
) =>
  prohibitedRewardReturnPattern.test(
    `${reward.title} ${reward.description} ${reward.deliveryEstimate}`,
  );

const hasMilestoneContent = (milestone: MilestoneDraft) =>
  Boolean(
    milestone.title.trim() ||
      milestone.description.trim() ||
      milestone.amountToman.trim() ||
      milestone.dueDays.trim(),
  );

const sanitizeRewardDraft = (reward: unknown): RewardDraft | null => {
  if (!reward || typeof reward !== "object") return null;
  const value = reward as Partial<Record<keyof RewardDraft, unknown>>;

  return {
    id: isString(value.id) && value.id ? value.id : crypto.randomUUID(),
    title: isString(value.title) ? value.title : "",
    description: isString(value.description) ? value.description : "",
    minAmountToman: isString(value.minAmountToman)
      ? value.minAmountToman
      : "",
    deliveryEstimate: isString(value.deliveryEstimate)
      ? value.deliveryEstimate
      : "",
    limit: isString(value.limit) ? value.limit : "",
  };
};

const sanitizeMilestoneDraft = (milestone: unknown): MilestoneDraft | null => {
  if (!milestone || typeof milestone !== "object") return null;
  const value = milestone as Partial<Record<keyof MilestoneDraft, unknown>>;

  return {
    id: isString(value.id) && value.id ? value.id : crypto.randomUUID(),
    title: isString(value.title) ? value.title : "",
    description: isString(value.description) ? value.description : "",
    amountToman: isString(value.amountToman) ? value.amountToman : "",
    dueDays: isString(value.dueDays) ? value.dueDays : "",
  };
};

const readStartProjectDraft = (): StartProjectDraft | null => {
  try {
    const raw = window.localStorage.getItem(START_PROJECT_DRAFT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StartProjectDraft>;
    const rewards = Array.isArray(parsed.rewards)
      ? parsed.rewards
          .map(sanitizeRewardDraft)
          .filter((reward): reward is RewardDraft => Boolean(reward))
      : [];
    const milestones = Array.isArray(parsed.milestones)
      ? parsed.milestones
          .map(sanitizeMilestoneDraft)
          .filter((milestone): milestone is MilestoneDraft => Boolean(milestone))
      : [];

    return {
      title: isString(parsed.title) ? parsed.title : "",
      selectedCategory: isString(parsed.selectedCategory)
        ? parsed.selectedCategory
        : null,
      goalAmountToman: isString(parsed.goalAmountToman)
        ? parsed.goalAmountToman
        : "",
      daysLeft: isString(parsed.daysLeft) ? parsed.daysLeft : "",
      summary: isString(parsed.summary) ? parsed.summary : "",
      description: isString(parsed.description) ? parsed.description : "",
      risks: isString(parsed.risks) ? parsed.risks : "",
      confirmTermsAgain:
        typeof parsed.confirmTermsAgain === "boolean"
          ? parsed.confirmTermsAgain
          : false,
      rewards,
      milestones: milestones.length > 0 ? milestones : [createEmptyMilestone()],
      savedAt: isString(parsed.savedAt) ? parsed.savedAt : "",
    };
  } catch {
    return null;
  }
};

const writeStartProjectDraft = (draft: StartProjectDraft) => {
  try {
    window.localStorage.setItem(START_PROJECT_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Browsers can reject localStorage in private mode or when quota is full.
  }
};

const clearStartProjectDraft = () => {
  try {
    window.localStorage.removeItem(START_PROJECT_DRAFT_KEY);
  } catch {
    // Ignore storage failures; form submission should not be blocked by draft cleanup.
  }
};

const openStartProjectFilesDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(START_PROJECT_FILES_DB_NAME, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(START_PROJECT_FILES_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const readStartProjectFilesDraft =
  async (): Promise<StartProjectFileDraft | null> => {
    try {
      const db = await openStartProjectFilesDb();
      return await new Promise<StartProjectFileDraft | null>(
        (resolve, reject) => {
          const transaction = db.transaction(
            START_PROJECT_FILES_STORE_NAME,
            "readonly",
          );
          const store = transaction.objectStore(
            START_PROJECT_FILES_STORE_NAME,
          );
          const request = store.get(START_PROJECT_FILES_KEY);

          request.onsuccess = () => {
            const value = request.result as Partial<StartProjectFileDraft>;
            const galleryImages = Array.isArray(value?.galleryImages)
              ? value.galleryImages.filter(
                  (file): file is File => file instanceof File,
                )
              : [];

            resolve(
              value
                ? {
                    coverImage:
                      value.coverImage instanceof File ? value.coverImage : null,
                    promoVideo:
                      value.promoVideo instanceof File ? value.promoVideo : null,
                    galleryImages,
                    savedAt: isString(value.savedAt) ? value.savedAt : "",
                  }
                : null,
            );
          };
          request.onerror = () => reject(request.error);
          transaction.oncomplete = () => db.close();
          transaction.onerror = () => db.close();
        },
      );
    } catch {
      return null;
    }
  };

const writeStartProjectFilesDraft = async (draft: StartProjectFileDraft) => {
  try {
    const db = await openStartProjectFilesDb();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        START_PROJECT_FILES_STORE_NAME,
        "readwrite",
      );
      const store = transaction.objectStore(START_PROJECT_FILES_STORE_NAME);
      store.put(draft, START_PROJECT_FILES_KEY);
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };
    });
  } catch {
    // File drafts are best-effort; users can still submit with current in-memory files.
  }
};

const clearStartProjectFilesDraft = async () => {
  try {
    const db = await openStartProjectFilesDb();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        START_PROJECT_FILES_STORE_NAME,
        "readwrite",
      );
      const store = transaction.objectStore(START_PROJECT_FILES_STORE_NAME);
      store.delete(START_PROJECT_FILES_KEY);
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };
    });
  } catch {
    // Ignore cleanup failures; stale file drafts can be overwritten by the next edit.
  }
};

const hasStartProjectDraftContent = (draft: StartProjectDraft) =>
  Boolean(
    draft.title.trim() ||
      draft.selectedCategory ||
      draft.goalAmountToman.trim() ||
      draft.daysLeft.trim() ||
      draft.summary.trim() ||
      draft.description.trim() ||
      draft.risks.trim() ||
      draft.confirmTermsAgain ||
      draft.rewards.some(hasRewardContent) ||
      draft.milestones.some(hasMilestoneContent),
  );

export default function StartProjectPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });
  const [loading, setLoading] = useState(false);
  const [checkingTerms, setCheckingTerms] = useState(true);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const restoredDraftRef = useRef(false);
  const submissionInFlightRef = useRef(false);
  const submissionKeyRef = useRef<string | null>(null);

  const [title, setTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Key | null>(null);
  const [goalAmountToman, setGoalAmountToman] = useState("");
  const [daysLeft, setDaysLeft] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [risks, setRisks] = useState("");
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [promoVideo, setPromoVideo] = useState<File | null>(null);
  const [galleryImages, setGalleryImages] = useState<File[]>([]);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);

  const [confirmTermsAgain, setConfirmTermsAgain] = useState(false);

  const [rewards, setRewards] = useState<RewardDraft[]>([]);
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    createEmptyMilestone(),
  ]);

  useEffect(() => {
    let active = true;

    const restoreDraft = async () => {
      const draft = readStartProjectDraft();
      const fileDraft = await readStartProjectFilesDraft();
      if (!active) return;

      if (draft && hasStartProjectDraftContent(draft)) {
        setTitle(draft.title);
        setSelectedCategory(draft.selectedCategory);
        setGoalAmountToman(draft.goalAmountToman);
        setDaysLeft(draft.daysLeft);
        setSummary(draft.summary);
        setDescription(draft.description);
        setRisks(draft.risks);
        setConfirmTermsAgain(draft.confirmTermsAgain);
        setRewards(draft.rewards);
        setMilestones(draft.milestones);
        setDraftSavedAt(draft.savedAt || null);
        restoredDraftRef.current = true;
      }

      if (
        fileDraft &&
        (fileDraft.coverImage ||
          fileDraft.promoVideo ||
          fileDraft.galleryImages.length > 0)
      ) {
        setCoverImage(fileDraft.coverImage);
        setPromoVideo(fileDraft.promoVideo);
        setGalleryImages(fileDraft.galleryImages);
        setCoverPreview(
          fileDraft.coverImage
            ? URL.createObjectURL(fileDraft.coverImage)
            : null,
        );
        setGalleryPreviews(
          fileDraft.galleryImages.map((file) => URL.createObjectURL(file)),
        );
        setDraftSavedAt((current) => current ?? fileDraft.savedAt ?? null);
        restoredDraftRef.current = true;
      }

      setDraftLoaded(true);
    };

    void restoreDraft();

    return () => {
      active = false;
    };
  }, []);

  const selectedCategoryValue = useMemo(
    () => (selectedCategory ? String(selectedCategory) : ""),
    [selectedCategory],
  );

  const selectedCategoryDetails = useMemo(
    () => categories.find((item) => item.id === selectedCategoryValue),
    [selectedCategoryValue],
  );

  const summaryChars = summary.trim().length;
  const descriptionChars = description.trim().length;
  const numericGoal = Number(goalAmountToman);
  const numericDays = Number(daysLeft);
  const milestoneTotal = milestones.reduce(
    (sum, milestone) => sum + (Number(milestone.amountToman) || 0),
    0,
  );
  const completedMilestoneCount = useMemo(
    () =>
      milestones.filter(
        (milestone) =>
          milestone.title.trim() &&
          milestone.description.trim() &&
          Number(milestone.amountToman) >= 100_000 &&
          Number(milestone.dueDays) >= 1,
      ).length,
    [milestones],
  );
  const completedRewardCount = useMemo(
    () =>
      rewards.filter(
        (reward) =>
          reward.title.trim() &&
          reward.description.trim() &&
          Number(reward.minAmountToman) >= 100_000,
      ).length,
    [rewards],
  );
  const hasCoverImage = Boolean(coverImage);
  const readySections = [
    title.trim().length >= 8,
    selectedCategoryValue.length > 0,
    Number.isFinite(numericGoal) && numericGoal >= 1_000_000,
    Number.isFinite(numericDays) && numericDays >= 1 && numericDays <= 60,
    summaryChars >= 40,
    descriptionChars >= 200,
    hasCoverImage,
    completedRewardCount > 0,
    completedMilestoneCount >= 3 && milestoneTotal === numericGoal,
    confirmTermsAgain,
  ].filter(Boolean).length;
  const completionPercent = Math.round((readySections / 10) * 100);
  const campaignChecklist = [
    {
      label: "اطلاعات اصلی",
      done:
        title.trim().length >= 8 &&
        selectedCategoryValue.length > 0 &&
        Number.isFinite(numericGoal) &&
        numericGoal >= 1_000_000 &&
        Number.isFinite(numericDays) &&
        numericDays >= 1 &&
        numericDays <= 60,
    },
    {
      label: "درباره پروژه",
      done: summaryChars >= 40 && descriptionChars >= 200,
    },
    {
      label: "عکس کاور",
      done: hasCoverImage,
    },
    {
      label: "پاداش‌ها",
      done: completedRewardCount > 0,
    },
    {
      label: "مراحل بودجه",
      done: completedMilestoneCount >= 3 && milestoneTotal === numericGoal,
    },
    {
      label: "تایید قوانین",
      done: confirmTermsAgain,
    },
  ];

  const canSubmit = useMemo(
    () => !loading && confirmTermsAgain,
    [confirmTermsAgain, loading],
  );

  useEffect(() => {
    const verifyTerms = async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace("/login?next=/start-project");
        return;
      }
      if (!me.termsAccepted) {
        router.replace("/terms/accept?next=/start-project");
        return;
      }
      setCheckingTerms(false);
    };

    void verifyTerms();
  }, [router]);

  useEffect(() => {
    if (!draftLoaded) return;

    const timeoutId = window.setTimeout(() => {
      const draft: StartProjectDraft = {
        title,
        selectedCategory: selectedCategoryValue || null,
        goalAmountToman,
        daysLeft,
        summary,
        description,
        risks,
        confirmTermsAgain,
        rewards,
        milestones,
        savedAt: new Date().toISOString(),
      };

      const hasFileDraftContent =
        Boolean(coverImage) || Boolean(promoVideo) || galleryImages.length > 0;

      if (!hasStartProjectDraftContent(draft)) {
        clearStartProjectDraft();
        if (!hasFileDraftContent) {
          setDraftSavedAt(null);
          restoredDraftRef.current = false;
        }
        return;
      }

      writeStartProjectDraft(draft);
      setDraftSavedAt(draft.savedAt);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [
    confirmTermsAgain,
    coverImage,
    daysLeft,
    description,
    draftLoaded,
    galleryImages,
    goalAmountToman,
    milestones,
    promoVideo,
    rewards,
    risks,
    selectedCategoryValue,
    summary,
    title,
  ]);

  useEffect(() => {
    if (!draftLoaded) return;

    const timeoutId = window.setTimeout(() => {
      const hasFileDraftContent =
        Boolean(coverImage) || Boolean(promoVideo) || galleryImages.length > 0;

      if (!hasFileDraftContent) {
        void clearStartProjectFilesDraft();
        return;
      }

      const savedAt = new Date().toISOString();
      void writeStartProjectFilesDraft({
        coverImage,
        promoVideo,
        galleryImages,
        savedAt,
      });
      setDraftSavedAt(savedAt);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [
    coverImage,
    draftLoaded,
    galleryImages,
    promoVideo,
  ]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      galleryPreviews.forEach((preview) => URL.revokeObjectURL(preview));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateReward = (id: string, key: keyof RewardDraft, value: string) => {
    setRewards((prev) =>
      prev.map((reward) =>
        reward.id === id ? { ...reward, [key]: value } : reward,
      ),
    );
  };

  const removeReward = (id: string) => {
    setRewards((prev) => prev.filter((reward) => reward.id !== id));
  };

  const addReward = () => {
    setRewards((prev) => [...prev, createEmptyReward()]);
  };

  const updateMilestone = (
    id: string,
    key: keyof MilestoneDraft,
    value: string,
  ) => {
    setMilestones((prev) =>
      prev.map((milestone) =>
        milestone.id === id ? { ...milestone, [key]: value } : milestone,
      ),
    );
  };

  const removeMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((milestone) => milestone.id !== id));
  };

  const addMilestone = () => {
    setMilestones((prev) => [...prev, createEmptyMilestone()]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionInFlightRef.current) return;

    submissionInFlightRef.current = true;
    const form = event.currentTarget;
    const finishSubmission = () => {
      submissionInFlightRef.current = false;
      setLoading(false);
    };
    setLoading(true);
    setStatus({ kind: "idle", message: "" });

    const normalizedTitle = title.trim();
    const normalizedSummary = summary.trim();
    const normalizedDescription = description.trim();

    if (!selectedCategoryValue) {
      setStatus({ kind: "error", message: "دسته‌بندی پروژه را انتخاب کن." });
      finishSubmission();
      return;
    }

    if (!normalizedTitle || normalizedTitle.length < 8) {
      setStatus({
        kind: "error",
        message: "عنوان حداقل باید ۸ کاراکتر باشه.",
      });
      finishSubmission();
      return;
    }

    if (!Number.isFinite(numericGoal) || numericGoal < 1_000_000) {
      setStatus({
        kind: "error",
        message: "هدف باید حداقل ۱٬۰۰۰٬۰۰۰ تومن باشه.",
      });
      finishSubmission();
      return;
    }

    if (!Number.isFinite(numericDays) || numericDays < 1 || numericDays > 60) {
      setStatus({
        kind: "error",
        message: "مدت کمپین باید بین ۱ تا ۶۰ روز باشه.",
      });
      finishSubmission();
      return;
    }

    if (normalizedSummary.length < 40) {
      setStatus({
        kind: "error",
        message: "خلاصه‌ت خیلی کوتاهه. حداقل ۴۰ کاراکتر بنویس.",
      });
      finishSubmission();
      return;
    }

    if (normalizedDescription.length < 200) {
      setStatus({
        kind: "error",
        message: "توضیحات کامل حداقل ۲۰۰ کاراکتر باشه.",
      });
      finishSubmission();
      return;
    }

    if (!coverImage) {
      setStatus({
        kind: "error",
        message: "برای ثبت پروژه، عکس کاور الزامی است.",
      });
      finishSubmission();
      return;
    }

    const normalizedMilestones = milestones
      .filter(
        (milestone) =>
          milestone.title.trim() ||
          milestone.description.trim() ||
          milestone.amountToman.trim() ||
          milestone.dueDays.trim(),
      )
      .map((milestone) => ({
        title: milestone.title.trim(),
        description: milestone.description.trim(),
        amountToman: Number(milestone.amountToman),
        dueDays: Number(milestone.dueDays),
      }));

    if (normalizedMilestones.length < 3) {
      setStatus({
        kind: "error",
        message: "حداقل ۳ مرحله بودجه تعریف کن.",
      });
      finishSubmission();
      return;
    }

    if (
      normalizedMilestones.some(
        (milestone) =>
          milestone.title.length < 3 ||
          milestone.description.length < 8 ||
          !Number.isFinite(milestone.amountToman) ||
          milestone.amountToman < 100_000 ||
          !Number.isFinite(milestone.dueDays) ||
          milestone.dueDays < 1,
      )
    ) {
      setStatus({
        kind: "error",
        message: "همه مراحل باید عنوان، توضیح، مبلغ و زمان معتبر داشته باشند.",
      });
      finishSubmission();
      return;
    }

    const normalizedMilestoneTotal = normalizedMilestones.reduce(
      (sum, milestone) => sum + milestone.amountToman,
      0,
    );

    if (normalizedMilestoneTotal !== numericGoal) {
      setStatus({
        kind: "error",
        message: "جمع مبلغ مراحل باید دقیقا برابر هدف مالی پروژه باشد.",
      });
      finishSubmission();
      return;
    }

    if (!confirmTermsAgain) {
      setStatus({
        kind: "error",
        message: "اول تیک قبول قوانین رو بزن.",
      });
      finishSubmission();
      return;
    }

    const normalizedRewards = rewards
      .filter(hasRewardContent)
      .map((reward) => ({
        title: reward.title.trim(),
        description: reward.description.trim(),
        minAmountToman: Number(reward.minAmountToman),
        deliveryEstimate: reward.deliveryEstimate.trim() || "نامشخص",
        ...(reward.limit.trim() ? { limit: Number(reward.limit) } : {}),
      }));

    if (normalizedRewards.length === 0) {
      setStatus({
        kind: "error",
        message: "حداقل یک پاداش کامل تعریف کن.",
      });
      finishSubmission();
      return;
    }

    if (
      normalizedRewards.some(
        (reward) =>
          reward.title.length < 3 ||
          reward.description.length < 8 ||
          !Number.isFinite(reward.minAmountToman) ||
          reward.minAmountToman < 100_000 ||
          (reward.limit !== undefined &&
            (!Number.isFinite(reward.limit) ||
              reward.limit < 1 ||
              reward.limit > 10_000)),
      )
    ) {
      setStatus({
        kind: "error",
        message:
          "همه پاداش‌ها باید عنوان، توضیح و حداقل مبلغ معتبر داشته باشند؛ ظرفیت هم باید بین ۱ تا ۱۰٬۰۰۰ باشد.",
      });
      finishSubmission();
      return;
    }

    if (normalizedRewards.some(hasProhibitedRewardReturn)) {
      setStatus({
        kind: "error",
        message: "پاداش نباید شامل درصد، سود یا بهره باشد.",
      });
      finishSubmission();
      return;
    }

    const formData = new FormData();
    formData.set("title", normalizedTitle);
    formData.set("category", selectedCategoryValue);
    formData.set("goalAmountToman", String(numericGoal));
    formData.set("daysLeft", String(numericDays));
    formData.set("summary", normalizedSummary);
    formData.set("description", normalizedDescription);
    formData.set("milestones", JSON.stringify(normalizedMilestones));
    if (coverImage) {
      formData.set("coverImage", coverImage);
    }
    if (promoVideo) {
      formData.set("promoVideo", promoVideo);
    }
    for (const image of galleryImages) {
      formData.append("galleryImages", image);
    }
    formData.set("rewards", JSON.stringify(normalizedRewards));
    if (risks.trim()) {
      formData.set("risks", risks.trim());
    }
    // Submit for moderation: the project enters the admin review queue and
    // goes live once approved.
    formData.set("submit", "true");
    formData.set("termsAcceptedAgain", String(confirmTermsAgain));
    formData.set("termsVersion", TERMS_VERSION);

    const controller = new AbortController();
    const submissionKey = submissionKeyRef.current ?? crypto.randomUUID();
    submissionKeyRef.current = submissionKey;
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      PROJECT_SUBMISSION_TIMEOUT_MS,
    );

    try {
      const response = await fetch(`${apiBase}/projects`, {
        method: "POST",
        body: formData,
        credentials: "include",
        headers: withAuthHeaders({ "Idempotency-Key": submissionKey }),
        signal: controller.signal,
      });

      const data = await response
        .json()
        .catch(() => ({ message: "ثبت پروژه ناموفق بود." }));

      if (!response.ok) {
        const issueDetails = Array.isArray(data?.issues)
          ? data.issues
              .map((issue: { path?: string; message?: string }) =>
                issue.path
                  ? `${issue.path}: ${issue.message ?? "نامعتبر"}`
                  : "",
              )
              .filter(Boolean)
              .join(" | ")
          : "";

        if (data.termsRequired) {
          finishSubmission();
          router.replace("/terms/accept?next=/start-project");
          return;
        }
        if (data.reconfirmTermsRequired) {
          setStatus({
            kind: "error",
            message: data.message ?? "اول تیک قبول قوانین رو بزن.",
          });
          finishSubmission();
          return;
        }
        setStatus({
          kind: "error",
          message:
            issueDetails !== ""
              ? `${data.message ?? "ثبت پروژه ناموفق بود."} (${issueDetails})`
              : (data.message ?? "ثبت پروژه ناموفق بود."),
        });
        finishSubmission();
        return;
      }

      setStatus({
        kind: "success",
        message: "پروژه با موفقیت برای بررسی ثبت شد.",
      });
      submissionKeyRef.current = null;
      clearStartProjectDraft();
      void clearStartProjectFilesDraft();
      setDraftSavedAt(null);
      restoredDraftRef.current = false;
      form.reset();
      setTitle("");
      setSelectedCategory(null);
      setGoalAmountToman("");
      setDaysLeft("");
      setSummary("");
      setDescription("");
      setRisks("");
      setCoverImage(null);
      setCoverPreview(null);
      setPromoVideo(null);
      setGalleryImages([]);
      setGalleryPreviews([]);
      setConfirmTermsAgain(false);
      setRewards([]);
      setMilestones([createEmptyMilestone()]);
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof Error && error.name === "AbortError"
            ? "ارسال پروژه بیشتر از حد معمول طول کشید. اتصال را بررسی کن و دوباره تلاش کن."
            : "ارتباط برقرار نشد. دوباره امتحان کن.",
      });
    } finally {
      window.clearTimeout(timeoutId);
      finishSubmission();
    }
  };

  if (checkingTerms) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
        <div className="h-32 animate-pulse rounded-2xl bg-[#f1efea]" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:space-y-8 md:px-8 md:py-12">
      <section className="rounded-2xl border border-[#e7e2d6] bg-white">
        <div className="grid gap-5 p-4 md:gap-6 md:p-8 xl:grid-cols-[minmax(0,1.45fr)_360px]">
          <div className="space-y-5">
            <div className="space-y-3">
              <h1 className="text-4xl font-black leading-tight text-[#131313] md:text-5xl">
                بیا پروژه‌ت رو بسازیم
              </h1>
              <p className="max-w-3xl text-base leading-8 text-[#555]">
                این فرم رو با حوصله پر کن. هر چقدر صفحه‌ت بهتر باشه، احتمال جذب
                حمایت بالاتر می‌ره.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4">
                <p className="text-xs text-[#888]">پیشرفت</p>
                <p className="mt-2 text-2xl font-black text-[#131313]">
                  {completionPercent}%
                </p>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4">
                <p className="text-xs text-[#888]">هدف</p>
                <p className="mt-2 text-2xl font-black text-[#131313]">
                  {numericGoal >= 1_000_000 ? formatToman(numericGoal) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4">
                <p className="text-xs text-[#888]">پاداش</p>
                <p className="mt-2 text-2xl font-black text-[#131313]">
                  {new Intl.NumberFormat("fa-IR").format(completedRewardCount)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#dde7e2] bg-white/95 p-4 shadow-[0_16px_50px_rgba(0,0,0,0.05)] md:p-5">
            <p className="text-sm font-black text-[#202020]">چک‌لیست</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e9e1d5]">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#0a7a69_0%,#31b49e_100%)]"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
            <div className="mt-4 space-y-3">
              {campaignChecklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-2xl bg-[#faf7f1] px-4 py-3 text-sm"
                >
                  <span>{item.label}</span>
                  <span
                    className={
                      item.done
                        ? "font-black text-[#067362]"
                        : "font-bold text-[#8a8174]"
                    }
                  >
                    {item.done ? "✓" : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_360px]">
        <form onSubmit={handleSubmit} className="space-y-5">
          {restoredDraftRef.current ? (
            <div className="rounded-xl border border-[#d9eee7] bg-[#eefaf6] p-4 text-sm font-bold leading-7 text-[#067362]">
              پیش‌نویس ذخیره‌شده بازیابی شد. می‌تونی از همین‌جا ادامه بدی.
            </div>
          ) : null}

          <Card className="border border-[#e2dbcf] bg-white">
            <Card.Content className="space-y-5 p-4 md:p-8">
              <div className="space-y-2">
                <p className="text-xs font-black tracking-[0.18em] text-[#067362]">
                  ۱
                </p>
                <h2 className="text-2xl font-black text-[#1e1e1e]">
                  اطلاعات اصلی
                </h2>
                <p className="text-sm leading-7 text-[#666]">
                  این چیزاییه که اول از همه به چشم میاد. خوب پرشون کن.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="project-title"
                    className="text-sm font-bold text-[#2b2b2b]"
                  >
                    عنوان پروژه
                  </Label>
                  <Input
                    id="project-title"
                    variant="secondary"
                    aria-label="عنوان پروژه"
                    placeholder="مثلا: اپلیکیشن یادگیری زبان برای بچه‌ها"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="w-full"
                  />
                  <p className="text-xs text-[#888]">حداقل ۸ کاراکتر</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Select
                    id="project-category"
                    className="w-full"
                    placeholder="دسته‌بندی را انتخاب کن"
                    value={selectedCategory}
                    onChange={(value) => setSelectedCategory(value)}
                    variant="secondary"
                  >
                    <Label htmlFor="project-category">دسته‌بندی</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {categories.map((category) => (
                          <ListBox.Item
                            key={category.id}
                            id={category.id}
                            textValue={category.name}
                          >
                            <div className="flex w-full items-center justify-between gap-3">
                              <span>{category.name}</span>
                              <span className="text-xs text-[#6f6f6f]">
                                {category.example}
                              </span>
                            </div>
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                  <p className="text-xs text-[#6a6a6a]">
                    {selectedCategoryDetails
                      ? `نمونه این دسته: ${selectedCategoryDetails.example}`
                      : "دسته‌بندی درست باعث دیده‌شدن بهتر پروژه می‌شود."}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="project-goal"
                    className="text-sm font-bold text-[#2b2b2b]"
                  >
                    هدف حمایت مالی‌گذاری (تومان)
                  </Label>
                  <NormalizedNumberInput
                    id="project-goal"
                    variant="secondary"
                    aria-label="هدف حمایت مالی‌گذاری"
                    placeholder="مثال: 850000000"
                    className="w-full font-sans"
                    value={goalAmountToman}
                    onValueChange={setGoalAmountToman}
                    formatThousands
                  />
                  <p className="text-xs text-[#6a6a6a]">
                    هزینه واقعی تولید + ارسال + کارمزد را در نظر بگیر.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="project-days"
                    className="text-sm font-bold text-[#2b2b2b]"
                  >
                    مدت کمپین (روز)
                  </Label>
                  <NormalizedNumberInput
                    id="project-days"
                    variant="secondary"
                    aria-label="مدت کمپین"
                    placeholder="مثال: 35"
                    className="w-full"
                    value={daysLeft}
                    onValueChange={setDaysLeft}
                  />
                  <p className="text-xs text-[#888]">
                    بین ۳۰ تا ۴۵ روز معمولا بهترین انتخابه
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#f2dcb0] bg-[#fff6df] p-4 text-sm leading-7 text-[#5a4b2f]">
                اگه به هدفت نرسی، پول حامی‌ها بهشون برمی‌گرده. پس هدفت رو
                واقع‌بینانه بذار.
              </div>
            </Card.Content>
          </Card>

          <Card className="border border-[#e2dbcf] bg-white">
            <Card.Content className="space-y-5 p-4 md:p-8">
              <div className="space-y-2">
                <p className="text-xs font-black tracking-[0.18em] text-[#067362]">
                  ۲
                </p>
                <h2 className="text-2xl font-black text-[#1e1e1e]">
                  درباره پروژه
                </h2>
                <p className="text-sm leading-7 text-[#666]">
                  بگو چی می‌سازی، چرا، و حامی چی گیرش میاد.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="project-summary"
                  className="text-sm font-bold text-[#2b2b2b]"
                >
                  خلاصه کوتاه
                </Label>
                <TextArea
                  id="project-summary"
                  variant="secondary"
                  rows={3}
                  className="w-full"
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  placeholder="یه جمله بگو که پروژه چیه و چی می‌خوای حل کنی."
                  required
                />
                <p className="text-xs text-[#888]">
                  ۲-۳ جمله کافیه · {summaryChars} کاراکتر
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="project-description"
                  className="text-sm font-bold text-[#2b2b2b]"
                >
                  توضیحات کامل
                </Label>
                <TextArea
                  id="project-description"
                  variant="secondary"
                  rows={8}
                  className="w-full"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="هر چی می‌خوای بگی همه‌ش رو بگو. کاملش کن، حامی‌ها همینو می‌خونن."
                  required
                />
                <p className="text-xs text-[#888]">
                  هرچی بیشتر و شفاف‌تر، بهتر · {descriptionChars} کاراکتر
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="project-risks"
                  className="text-sm font-bold text-[#2b2b2b]"
                >
                  ریسک‌ها و چالش‌ها{" "}
                  <span className="font-normal text-[#888]">(اختیاری)</span>
                </Label>
                <TextArea
                  id="project-risks"
                  variant="secondary"
                  rows={4}
                  className="w-full"
                  value={risks}
                  onChange={(event) => setRisks(event.target.value)}
                  placeholder="صادقانه بگو چه ریسک‌هایی ممکنه پیش بیاد و چطور مدیریتشون می‌کنی. حامی‌ها به این بخش اعتماد می‌کنن."
                />
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-bold text-[#2b2b2b]">
                    عکس کاور <span className="text-[#c13030]">(الزامی)</span>
                  </Label>
                  <label
                    htmlFor="project-cover-image"
                    className="group relative flex aspect-[16/9] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#dcd6c8] bg-[#faf7f1] transition hover:border-[#067362] hover:bg-[#f4fbf7]"
                  >
                    {coverPreview ? (
                      <>
                        <img
                          src={coverPreview}
                          alt="پیش‌نمایش کاور"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                          <span className="rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-[#111] opacity-0 transition group-hover:opacity-100">
                            عوض کن
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center">
                        <UploadIcon />
                        <p className="mt-2 text-sm font-bold text-[#555]">
                          روی این کادر بزن یا عکس بکش بنداز
                        </p>
                        <p className="mt-1 text-xs text-[#888]">
                          افقی، باکیفیت (حداقل ۱۲۰۰×۶۷۵)
                        </p>
                      </div>
                    )}
                  </label>
                  <input
                    id="project-cover-image"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setCoverImage(file);
                      if (coverPreview) URL.revokeObjectURL(coverPreview);
                      setCoverPreview(file ? URL.createObjectURL(file) : null);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold text-[#2b2b2b]">
                    عکس‌های بیشتر{" "}
                    <span className="text-[#888]">(تا ۶ تا، اختیاری)</span>
                  </Label>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                    {galleryPreviews.map((preview, index) => (
                      <div
                        key={preview}
                        className="group relative aspect-square overflow-hidden rounded-xl border border-[#e7e2d6] bg-[#faf7f1]"
                      >
                        <img
                          src={preview}
                          alt={`گالری ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(preview);
                            setGalleryPreviews((prev) =>
                              prev.filter((_, i) => i !== index),
                            );
                            setGalleryImages((prev) =>
                              prev.filter((_, i) => i !== index),
                            );
                          }}
                          aria-label="حذف عکس"
                          className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white opacity-0 transition group-hover:opacity-100"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {galleryPreviews.length < 6 ? (
                      <label
                        htmlFor="project-gallery-images"
                        className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-[#dcd6c8] bg-[#faf7f1] text-3xl text-[#888] transition hover:border-[#067362] hover:text-[#067362]"
                      >
                        +
                      </label>
                    ) : null}
                  </div>
                  <input
                    id="project-gallery-images"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(event) => {
                      const incoming = Array.from(event.target.files ?? []);
                      const remaining = 6 - galleryImages.length;
                      const accepted = incoming.slice(
                        0,
                        Math.max(0, remaining),
                      );
                      const previews = accepted.map((file) =>
                        URL.createObjectURL(file),
                      );
                      setGalleryImages((prev) => [...prev, ...accepted]);
                      setGalleryPreviews((prev) => [...prev, ...previews]);
                      event.target.value = "";
                    }}
                  />
                  <p className="text-xs text-[#888]">
                    این‌ها توی صفحه پروژه نمایش داده می‌شن
                  </p>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="project-promo-video"
                    className="text-sm font-bold text-[#2b2b2b]"
                  >
                    ویدیو معرفی <span className="text-[#888]">(اختیاری)</span>
                  </Label>
                  <Input
                    id="project-promo-video"
                    variant="secondary"
                    type="file"
                    accept="video/*"
                    aria-label="ویدیو معرفی"
                    onChange={(event) =>
                      setPromoVideo(event.target.files?.[0] ?? null)
                    }
                  />
                  <p className="text-xs text-[#888]">
                    ۳۰ تا ۹۰ ثانیه بهترین جواب رو می‌ده
                  </p>
                  {promoVideo ? (
                    <p className="text-xs font-bold text-[#067362]">
                      ✓ {promoVideo.name}
                    </p>
                  ) : null}
                </div>
              </div>
            </Card.Content>
          </Card>

          <Card className="border border-[#e2dbcf] bg-white">
            <Card.Content className="space-y-4 p-4 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-black tracking-[0.18em] text-[#067362]">
                    ۳
                  </p>
                  <h2 className="text-2xl font-black text-[#1e1e1e]">
                    مراحل بودجه
                  </h2>
                  <p className="text-sm leading-7 text-[#666]">
                    مشخص کن پول پروژه مرحله‌به‌مرحله برای چه کاری خرج می‌شود.
                    حداقل ۳ مرحله لازم است؛ بعدا برای هر مرحله آپدیت می‌گذاری
                    و حامی‌ها تایید می‌کنند.
                  </p>
                </div>
                <Button
                  type="button"
                  className="rounded-full bg-[#067362] px-4 py-2 font-bold text-white"
                  onPress={addMilestone}
                >
                  + مرحله جدید
                </Button>
              </div>

              <div className="rounded-2xl border border-[#f2dcb0] bg-[#fff6df] p-4 text-sm leading-7 text-[#5a4b2f]">
                جمع مراحل: {formatToman(milestoneTotal)} از هدف{" "}
                {numericGoal >= 1_000_000 ? formatToman(numericGoal) : "—"}
              </div>

              <div className="space-y-4">
                {milestones.map((milestone, index) => (
                  <div
                    key={milestone.id}
                    className="space-y-3 rounded-2xl border border-[#e8e2d8] bg-[#fcfbf8] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-black text-[#1f1f1f]">
                        مرحله {index + 1}
                      </p>
                      {milestones.length > 1 ? (
                        <Button
                          type="button"
                          variant="danger-soft"
                          onPress={() => removeMilestone(milestone.id)}
                        >
                          حذف
                        </Button>
                      ) : null}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`milestone-title-${milestone.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          عنوان مرحله
                        </Label>
                        <Input
                          id={`milestone-title-${milestone.id}`}
                          variant="secondary"
                          aria-label={`عنوان مرحله ${index + 1}`}
                          placeholder="مثلا: طراحی قالب و نمونه اولیه"
                          value={milestone.title}
                          onChange={(event) =>
                            updateMilestone(
                              milestone.id,
                              "title",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`milestone-amount-${milestone.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          مبلغ این مرحله (تومان)
                        </Label>
                        <NormalizedNumberInput
                          id={`milestone-amount-${milestone.id}`}
                          variant="secondary"
                          aria-label={`مبلغ مرحله ${index + 1}`}
                          placeholder="مثال: 250000000"
                          value={milestone.amountToman}
                          onValueChange={(value) =>
                            updateMilestone(milestone.id, "amountToman", value)
                          }
                          formatThousands
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`milestone-description-${milestone.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          خروجی قابل تایید
                        </Label>
                        <TextArea
                          id={`milestone-description-${milestone.id}`}
                          variant="secondary"
                          rows={3}
                          aria-label={`خروجی مرحله ${index + 1}`}
                          placeholder="شفاف بنویس حامی‌ها باید چه چیزی را ببینند و تایید کنند."
                          value={milestone.description}
                          onChange={(event) =>
                            updateMilestone(
                              milestone.id,
                              "description",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`milestone-days-${milestone.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          زمان انجام (روز)
                        </Label>
                        <NormalizedNumberInput
                          id={`milestone-days-${milestone.id}`}
                          variant="secondary"
                          aria-label={`زمان مرحله ${index + 1}`}
                          placeholder="مثال: 20"
                          value={milestone.dueDays}
                          onValueChange={(value) =>
                            updateMilestone(milestone.id, "dueDays", value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card.Content>
          </Card>

          <Card className="border border-[#e2dbcf] bg-white">
            <Card.Content className="space-y-4 p-4 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-black tracking-[0.18em] text-[#067362]">
                    ۴
                  </p>
                  <h2 className="text-2xl font-black text-[#1e1e1e]">
                    پاداش‌ها
                  </h2>
                  <p className="text-sm text-[#666]">
                    حداقل یک پاداش کامل تعریف کن تا حامی‌ها بتوانند از پروژه
                    حمایت کنند.
                    {completedRewardCount > 0
                      ? ` (${completedRewardCount} پاداش آماده)`
                      : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  className="rounded-full bg-[#067362] px-4 py-2 font-bold text-white"
                  onPress={addReward}
                >
                  + پاداش جدید
                </Button>
              </div>

              <div className="rounded-2xl bg-[#faf7f1] p-4 text-sm leading-7 text-[#555]">
                مثال: «۵۰۰ هزار تومن: نسخه کامل محصول + اسمت توی صفحه تشکر +
                تحویل تا ۴۵ روز»
              </div>

              <Separator />

              <div className="space-y-4">
                {rewards.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#d8d0c4] bg-[#faf7f1] p-5 text-sm leading-7 text-[#666]">
                    حداقل یک پاداش لازم است. از دکمه «+ پاداش جدید» استفاده کن.
                  </div>
                ) : null}
                {rewards.map((reward, index) => (
                  <div
                    key={reward.id}
                    className="space-y-3 rounded-2xl border border-[#e8e2d8] bg-[#fcfbf8] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-black text-[#1f1f1f]">
                        پاداش شماره {index + 1}
                      </p>
                      <Button
                        type="button"
                        variant="danger-soft"
                        onPress={() => removeReward(reward.id)}
                      >
                        حذف
                      </Button>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`reward-title-${reward.id}`}
                        className="text-sm font-bold text-[#2b2b2b]"
                      >
                        عنوان پاداش
                      </Label>
                      <Input
                        id={`reward-title-${reward.id}`}
                        variant="secondary"
                        aria-label={`عنوان پاداش ${index + 1}`}
                        className="w-full"
                        placeholder="مثال: بسته حامی نقره‌ای"
                        value={reward.title}
                        onChange={(event) =>
                          updateReward(reward.id, "title", event.target.value)
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`reward-description-${reward.id}`}
                        className="text-sm font-bold text-[#2b2b2b]"
                      >
                        توضیح پاداش
                      </Label>
                      <TextArea
                        id={`reward-description-${reward.id}`}
                        variant="secondary"
                        rows={3}
                        className="w-full"
                        aria-label={`توضیح پاداش ${index + 1}`}
                        placeholder="شفاف بنویس کاربر دقیقا چه چیزی دریافت می‌کند."
                        value={reward.description}
                        onChange={(event) =>
                          updateReward(
                            reward.id,
                            "description",
                            event.target.value,
                          )
                        }
                      />
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`reward-min-${reward.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          حداقل مبلغ (تومان)
                        </Label>
                        <NormalizedNumberInput
                          id={`reward-min-${reward.id}`}
                          variant="secondary"
                          aria-label={`حداقل مبلغ پاداش ${index + 1}`}
                          className="w-full"
                          placeholder="مثال: 500000"
                          value={reward.minAmountToman}
                          onValueChange={(value) =>
                            updateReward(reward.id, "minAmountToman", value)
                          }
                          formatThousands
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`reward-delivery-${reward.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          زمان تحویل
                        </Label>
                        <Input
                          id={`reward-delivery-${reward.id}`}
                          variant="secondary"
                          aria-label={`زمان تحویل پاداش ${index + 1}`}
                          className="w-full"
                          placeholder="مثال: ۴۵ روز بعد از پایان کمپین"
                          value={reward.deliveryEstimate}
                          onChange={(event) =>
                            updateReward(
                              reward.id,
                              "deliveryEstimate",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`reward-limit-${reward.id}`}
                          className="text-sm font-bold text-[#2b2b2b]"
                        >
                          ظرفیت (اختیاری)
                        </Label>
                        <NormalizedNumberInput
                          id={`reward-limit-${reward.id}`}
                          variant="secondary"
                          aria-label={`ظرفیت پاداش ${index + 1}`}
                          className="w-full"
                          placeholder="مثال: 100"
                          value={reward.limit}
                          onValueChange={(value) =>
                            updateReward(reward.id, "limit", value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card.Content>
          </Card>

          <Card className="border border-[#e2dbcf] bg-white">
            <Card.Content className="space-y-4 p-4 md:p-8">
              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#067362]">
                  ۵. Review
                </p>
                <h2 className="text-xl font-black text-[#1e1e1e]">آخرین قدم</h2>
              </div>
              <div className="rounded-xl border border-[#f2dcb0] bg-[#fff6df] p-4 text-sm leading-7 text-[#5a4b2f]">
                با ثبت پروژه، یه تعهد قانونی به حامی‌ها داری.{" "}
                <Link
                  href="/terms"
                  className="font-black text-[#067362] underline"
                >
                  قوانین رو ببین
                </Link>
                .
              </div>

              <Checkbox
                variant="secondary"
                id="start-project-terms-reconfirm"
                isSelected={confirmTermsAgain}
                onChange={setConfirmTermsAgain}
              >
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Content>
                  <Label htmlFor="start-project-terms-reconfirm">
                    قوانین رو خوندم و می‌پذیرم
                  </Label>
                </Checkbox.Content>
              </Checkbox>
            </Card.Content>
          </Card>

          <Button
            type="submit"
            size="lg"
            isDisabled={!canSubmit}
            className="w-full rounded-full bg-[#111] py-3 text-base font-black text-white"
          >
            {loading ? "در حال ثبت پروژه..." : "ثبت پروژه"}
          </Button>

          {status.kind !== "idle" ? (
            <p
              className={
                status.kind === "success"
                  ? "rounded-xl bg-[#e8f8f4] p-4 text-sm text-[#067362]"
                  : "rounded-xl bg-[#ffecec] p-4 text-sm text-[#c13030]"
              }
            >
              {status.message}
            </p>
          ) : null}
        </form>

        <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start">
          <Card className="border border-[#ded7cb] bg-white">
            <Card.Content className="space-y-4 p-4 md:p-6">
              <div className="rounded-2xl border border-[#d9eee7] bg-[#eefaf6] p-4 text-sm leading-7 text-[#067362]">
                <p className="font-black">ذخیره خودکار پیش‌نویس</p>
                <p className="mt-1 text-xs text-[#2f7f72]">
                  {draftSavedAt
                    ? "آخرین تغییرات همین مرورگر ذخیره شده."
                    : "به محض شروع نوشتن، اطلاعات در همین مرورگر ذخیره می‌شود."}
                </p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#888]">پیش‌نمایش</p>
                  <p className="mt-1 text-xl font-black text-[#131313]">
                    {title.trim() || "عنوان پروژه"}
                  </p>
                </div>
                <span className="rounded-full bg-[#e8f8f4] px-3 py-1 text-xs font-black text-[#067362]">
                  {selectedCategoryDetails?.name ?? "دسته‌بندی"}
                </span>
              </div>

              <div className="rounded-2xl border border-[#ece5d8] bg-[#fcfbf8] p-4">
                <p className="text-sm leading-7 text-[#555]">
                  {summary.trim() ||
                    "اینجا خلاصه پروژه‌ت می‌اد. اولین چیزیه که حامی می‌خونه."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-[#faf7f1] p-4">
                  <p className="text-xs text-[#888]">هدف</p>
                  <p className="mt-2 font-black">
                    {numericGoal >= 1_000_000 ? formatToman(numericGoal) : "—"}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#faf7f1] p-4">
                  <p className="text-xs text-[#888]">مدت</p>
                  <p className="mt-2 font-black">
                    {numericDays >= 1
                      ? `${new Intl.NumberFormat("fa-IR").format(numericDays)} روز`
                      : "—"}
                  </p>
                </div>
              </div>
            </Card.Content>
          </Card>

          <Card className="border border-[#ded7cb] bg-white">
            <Card.Content className="space-y-3 p-5">
              <h3 className="text-base font-black text-[#1d1d1d]">
                چند تا نکته
              </h3>
              <ul className="space-y-2 text-sm leading-7 text-[#555]">
                <li>• عنوان رو روشن و مشخص بنویس</li>
                <li>• خلاصه باید سریع بگه پروژه چیه</li>
                <li>• یه پاداش ارزون، یکی متوسط، یکی گرون</li>
                <li>• ویدیو ۶۰ ثانیه‌ای واقعا کار می‌کنه</li>
              </ul>
            </Card.Content>
          </Card>
        </aside>
      </div>
    </main>
  );
}

function UploadIcon() {
  return (
    <svg
      className="mx-auto h-9 w-9 text-[#888]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
