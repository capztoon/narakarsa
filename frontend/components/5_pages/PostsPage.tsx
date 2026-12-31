"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Filter, LoaderCircle } from "lucide-react";
import { Button, Switch, Textarea } from "@/components/1_atoms";
import { FeedPostCard, type FeedPostData } from "@/components/2_molecules/FeedPostCard";
import { BottomDrawer, EmptyState } from "@/components/2_molecules";
import {
  CreateFab,
  MobileConnectionsMenu,
  PostsCommunitySidebar,
  POST_TOPICS,
  type PostTopic,
} from "@/components/3_organisms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { createPost as createPostRequest, getPost, getPosts } from "@/services/post.service";
import { getConnections } from "@/services/connection.service";
import type { ConnectionAccount } from "@/lib/connection-data";
import { PostDetailView } from "./PostDetailView";

type FeedSort = "newest" | "oldest";
type FeedTab = "for-you" | "following";
type ExploreFilter = "Semua" | "Populer" | "Terdekat" | "Promo";
type CategoryFilter = Exclude<PostTopic, ExploreFilter>;

const POST_CATEGORIES = [
  "Pernikahan",
  "Ulang tahun",
  "Dekorasi",
  "Katering",
  "Fotografi",
  "Musik & hiburan",
] as const;

const CATEGORY_PARAM_TO_TOPIC: Record<string, CategoryFilter> = {
  pernikahan: "Pernikahan",
  "ulang-tahun": "Ulang tahun",
  dekorasi: "Dekorasi",
  katering: "Katering",
  fotografi: "Fotografi",
  musik: "Musik & hiburan",
};
const TOPIC_SECTIONS: (
  | { title: string; selectionMode: "single"; topics: readonly ExploreFilter[] }
  | { title: string; selectionMode: "multiple"; topics: readonly CategoryFilter[] }
)[] = [
  {
    title: "Jelajahi",
    selectionMode: "single",
    topics: ["Semua", "Populer", "Terdekat", "Promo"],
  },
  {
    title: "Kategori",
    selectionMode: "multiple",
    topics: ["Pernikahan", "Ulang tahun", "Dekorasi", "Katering", "Fotografi", "Musik & hiburan"],
  },
];

function TopicFilterButton({
  topic,
  selected,
  onClick,
}: {
  topic: PostTopic;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm transition ${
        selected
          ? "border-primary bg-tonal font-medium text-on-tonal"
          : "border-outline text-on-surface-muted hover:bg-surface"
      }`}
    >
      {POST_TOPICS.find((item) => item.value === topic)?.label ?? topic}
    </button>
  );
}

function isExploreFilter(topic: PostTopic): topic is ExploreFilter {
  return topic === "Semua" || topic === "Populer" || topic === "Terdekat" || topic === "Promo";
}

export function PostsPage() {
  const { query, setQuery, setSubPageHeader } = useGlobalSearch();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") ?? "";
  const selectedPostId = searchParams.get("post");
  const [posts, setPosts] = useState<FeedPostData[]>([]);
  const [detailPost, setDetailPost] = useState<FeedPostData | null>(null);
  const [connectionState, setConnectionState] = useState<{
    followers: ConnectionAccount[];
    following: ConnectionAccount[];
    error: string;
  }>({ followers: [], following: [], error: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [createError, setCreateError] = useState("");
  const [reload, setReload] = useState(0);
  const [exploreFilter, setExploreFilter] = useState<ExploreFilter>("Semua");
  const [selectedCategories, setSelectedCategories] = useState<CategoryFilter[]>(
    () => {
      const initialCategory = CATEGORY_PARAM_TO_TOPIC[categoryParam];
      return initialCategory ? [initialCategory] : [];
    },
  );
  const [feedTab, setFeedTab] = useState<FeedTab>("for-you");
  const [sortOrder, setSortOrder] = useState<FeedSort>("newest");
  const [isCompactView, setIsCompactView] = useState(false);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [draftBody, setDraftBody] = useState("");
  const [draftCategory, setDraftCategory] = useState<string>(POST_CATEGORIES[0]);
  const selectedPost =
    posts.find((post) => post.id === selectedPostId) ??
    (detailPost?.id === selectedPostId ? detailPost : null);
  const activeFilterLabel =
    selectedCategories.length > 1
      ? "Custom"
      : selectedCategories[0] ?? exploreFilter;
  const sortLabel = sortOrder === "newest" ? "Terbaru" : "Terlama";
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getConnections("followers", controller.signal),
      getConnections("following", controller.signal),
    ])
      .then(([followers, following]) => {
        setConnectionState({ followers, following, error: "" });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setConnectionState({
          followers: [],
          following: [],
          error: error instanceof Error ? error.message : "Koneksi belum dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setLoadError("");
      getPosts(
        {
          tab: feedTab,
          sort: exploreFilter === "Populer" ? "popular" : sortOrder,
          filter:
            exploreFilter === "Promo"
              ? "promo"
              : exploreFilter === "Terdekat"
                ? "nearby"
                : "all",
          search: query.trim(),
          categories: selectedCategories,
        },
        controller.signal,
      )
        .then(setPosts)
        .catch((error: unknown) => {
          if (error instanceof Error && error.name === "AbortError") return;
          setLoadError(error instanceof Error ? error.message : "Postingan gagal dimuat.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoading(false);
        });
    }, query.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [exploreFilter, feedTab, query, reload, selectedCategories, sortOrder]);

  useEffect(() => {
    if (!selectedPostId || posts.some((post) => post.id === selectedPostId)) {
      return;
    }
    const controller = new AbortController();
    getPost(selectedPostId, controller.signal)
      .then(setDetailPost)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setLoadError(error instanceof Error ? error.message : "Postingan gagal dimuat.");
      });
    return () => controller.abort();
  }, [posts, selectedPostId]);

  useEffect(() => {
    if (!selectedPost) {
      setSubPageHeader(null);
      return;
    }

    setSubPageHeader({
      pathname: "/posts",
      title: "Detail postingan",
      fallbackHref: "/posts",
    });
  }, [selectedPost, setSubPageHeader]);

  const visiblePosts = posts;
  const isUnfilteredFollowingEmpty =
    feedTab === "following" &&
    visiblePosts.length === 0 &&
    !query &&
    exploreFilter === "Semua" &&
    selectedCategories.length === 0;

  function toggleCategory(category: CategoryFilter) {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((selected) => selected !== category)
        : [...current, category],
    );
  }

  function handleSidebarTopicChange(topic: PostTopic) {
    if (isExploreFilter(topic)) {
      setExploreFilter(topic);
      return;
    }

    toggleCategory(topic);
  }

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draftBody.trim();
    if (!body || isCreatingPost) return;

    setIsCreatingPost(true);
    setCreateError("");
    try {
      await createPostRequest({ category: draftCategory, content: body });
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Postingan gagal dibagikan.");
      setIsCreatingPost(false);
      return;
    }
    setExploreFilter("Semua");
    setSelectedCategories([]);
    setSortOrder("newest");
    setFeedTab("for-you");
    setQuery("");
    setDraftBody("");
    setIsComposerOpen(false);
    setIsCreatingPost(false);
    setReload((value) => value + 1);
  }

  return (
    <>
      <div>
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
          <section aria-label={selectedPost ? "Detail postingan" : "Feed postingan"} className="min-w-0">
            {selectedPostId && !selectedPost ? (
              loadError ? (
                <EmptyState
                  title="Postingan belum dapat dimuat"
                  description={loadError}
                  actionLabel="Coba lagi"
                  onAction={() => {
                    setLoadError("");
                    setDetailPost(null);
                    setReload((value) => value + 1);
                  }}
                />
              ) : (
                <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                  Memuat postingan...
                </div>
              )
            ) : selectedPost ? (
              <PostDetailView key={selectedPost.id} post={selectedPost} />
            ) : (
              <>
                <div className="mb-0 lg:mb-4">
                  <div className="flex items-center justify-between gap-3 border-b border-outline">
                    <div
                      className="flex min-w-0 items-center gap-1"
                      role="tablist"
                      aria-label="Feed postingan"
                    >
                      {([
                        ["for-you", "Untuk Anda"],
                        ["following", "Mengikuti"],
                      ] as const).map(([tab, label]) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={feedTab === tab}
                          onClick={() => setFeedTab(tab)}
                          className={`relative -mb-px border-b-2 px-2 py-3 text-sm font-semibold transition sm:px-3 ${
                            feedTab === tab
                              ? "border-primary text-primary"
                              : "border-transparent text-on-surface-muted hover:text-on-surface"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="hidden shrink-0 items-center gap-2 lg:flex">
                      <Switch
                        checked={isCompactView}
                        onChange={setIsCompactView}
                        label="Pilih tampilan postingan"
                      />
                      <Button
                        type="button"
                        variant="outlined"
                        size="sm"
                        onClick={() => setIsFilterDrawerOpen(true)}
                        className="h-9 whitespace-nowrap px-3"
                        aria-label={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
                        title={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
                      >
                        {activeFilterLabel}
                        {sortOrder === "newest" ? (
                          <ArrowUp className="size-4" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 pb-0 lg:hidden">
                    <MobileConnectionsMenu />
                    <div className="flex shrink-0 items-center gap-2">
                      <Switch
                        checked={isCompactView}
                        onChange={setIsCompactView}
                        label="Pilih tampilan postingan"
                      />
                      <Button
                        type="button"
                        variant="outlined"
                        size="sm"
                        onClick={() => setIsFilterDrawerOpen(true)}
                        className="h-9 whitespace-nowrap px-3"
                        aria-label={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
                        title={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
                      >
                        {activeFilterLabel}
                        {sortOrder === "newest" ? (
                          <ArrowUp className="size-4" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3" aria-live="polite">
                  {isLoading ? (
                    <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
                      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                      Memuat postingan...
                    </div>
                  ) : loadError ? (
                    <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5">
                      <p role="alert" className="text-sm text-danger">{loadError}</p>
                      <button
                        type="button"
                        onClick={() => setReload((value) => value + 1)}
                        className="mt-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Coba lagi
                      </button>
                    </div>
                  ) : visiblePosts.length > 0 ? (
                    visiblePosts.map((post) => (
                      <FeedPostCard key={post.id} post={post} compact={isCompactView} />
                    ))
                  ) : (
                    <EmptyState
                      title={
                        isUnfilteredFollowingEmpty
                          ? "Belum ada postingan dari akun yang kamu ikuti"
                          : "Postingan tidak ditemukan"
                      }
                      description={
                        isUnfilteredFollowingEmpty
                          ? "Postingan dari akun yang kamu ikuti akan muncul di sini."
                          : "Coba ubah kata kunci atau filter yang dipilih."
                      }
                      actionLabel={isUnfilteredFollowingEmpty ? undefined : "Hapus filter"}
                      onAction={
                        isUnfilteredFollowingEmpty
                          ? undefined
                          : () => {
                              setExploreFilter("Semua");
                              setSelectedCategories([]);
                              setSortOrder("newest");
                              setQuery("");
                            }
                      }
                    />
                  )}
                </div>
              </>
            )}
          </section>

          <PostsCommunitySidebar
            posts={posts}
            onTopicChange={handleSidebarTopicChange}
            followers={connectionState.followers}
            following={connectionState.following}
            connectionError={connectionState.error}
          />
        </div>
      </div>

      {!selectedPost && <CreateFab label="Post" />}

      <BottomDrawer
        open={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        title="Filter postingan"
        showPrimaryExpandButton
        primaryContent={
          <>
            {exploreFilter !== "Semua" ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
                <Filter className="size-4" aria-hidden="true" />
                {exploreFilter}
              </span>
            ) : selectedCategories.length === 0 ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
                <Filter className="size-4" aria-hidden="true" />
                Semua
              </span>
            ) : null}
            {selectedCategories.map((category) => (
              <span
                key={category}
                className="inline-flex items-center rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal"
              >
                {category}
              </span>
            ))}
            <span className="inline-flex items-center rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
              {sortOrder === "newest" ? "Terbaru" : "Terlama"}
            </span>
          </>
        }
      >
        <div className="space-y-6">
          {TOPIC_SECTIONS.map((section) => (
            <fieldset key={section.title}>
              <legend className="mb-2 text-sm font-semibold text-on-surface">
                {section.title}
              </legend>
              <div className="flex flex-wrap gap-2">
                {section.selectionMode === "single"
                  ? section.topics.map((topic) => (
                      <TopicFilterButton
                        key={topic}
                        topic={topic}
                        selected={exploreFilter === topic}
                        onClick={() => setExploreFilter(topic)}
                      />
                    ))
                  : section.topics.map((category) => (
                      <TopicFilterButton
                        key={category}
                        topic={category}
                        selected={selectedCategories.includes(category)}
                        onClick={() => toggleCategory(category)}
                      />
                    ))}
              </div>
            </fieldset>
          ))}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-on-surface">Urutan waktu</legend>
            <div className="flex gap-2">
              {([
                ["newest", "Terbaru"],
                ["oldest", "Terlama"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={sortOrder === value}
                  onClick={() => setSortOrder(value)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    sortOrder === value
                      ? "border-primary bg-tonal font-medium text-on-tonal"
                      : "border-outline text-on-surface-muted hover:bg-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </BottomDrawer>

      {!selectedPost && <BottomDrawer
        open={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        title="Buat postingan"
        primaryContent={
          <div className="space-y-3">
            <p className="text-sm font-semibold text-on-surface">Draf postingan</p>
            <p className="whitespace-pre-line text-sm text-on-surface-muted">
              {draftBody || "Mulai dengan menulis cerita, ide, atau inspirasi acara."}
            </p>
            <p className="text-xs text-on-surface-muted">
              Tarik ke atas untuk mengedit isi dan memilih kategori.
            </p>
          </div>
        }
      >
        <form className="space-y-4" onSubmit={createPost}>
          <Textarea
            aria-label="Tulis postingan"
            label="Apa yang ingin kamu bagikan?"
            placeholder="Bagikan cerita, ide, atau inspirasi acara..."
            value={draftBody}
            maxLength={500}
            onChange={(event) => setDraftBody(event.target.value)}
          />
          {createError && (
            <p className="text-sm text-danger" role="alert">{createError}</p>
          )}
          <label className="block space-y-1.5">
            <span className="block px-1 text-xs font-medium text-on-surface-muted">
              Kategori
            </span>
            <select
              aria-label="Kategori postingan"
              value={draftCategory}
              onChange={(event) => setDraftCategory(event.target.value)}
              className="h-11 w-full rounded-xl border border-outline-strong/50 bg-white px-4 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
            >
              {POST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-on-surface-muted">{draftBody.length}/500</span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="text"
                onClick={() => setIsComposerOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={!draftBody.trim() || isCreatingPost}>
                {isCreatingPost ? "Membagikan..." : "Bagikan"}
              </Button>
            </div>
          </div>
        </form>
      </BottomDrawer>}
    </>
  );
}
