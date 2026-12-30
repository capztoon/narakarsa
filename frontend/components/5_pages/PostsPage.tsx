"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Filter } from "lucide-react";
import { Button, Switch, Textarea } from "@/components/1_atoms";
import { FeedPostCard, type FeedPostData, type PostArtwork } from "@/components/2_molecules/FeedPostCard";
import { BottomDrawer, EmptyState } from "@/components/2_molecules";
import {
  CreateFab,
  MobileConnectionsMenu,
  PostsCommunitySidebar,
  POST_TOPICS,
  type PostTopic,
} from "@/components/3_organisms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { PROFILE_POSTS } from "@/lib/profile-data";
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

const INITIAL_POSTS: FeedPostData[] = [
  {
    id: "panjang-dummy-1",
    author: "Ruang Cerita Panjang",
    handle: "@ruangcerita",
    createdAt: "Baru saja",
    category: "Dekorasi",
    body: "Ini adalah dummy postingan yang sengaja dibuat dengan teks sangat panjang untuk menguji perilaku pemotongan. Pesan ini harus tetap terbaca dengan rapi hingga batas tiga baris, lalu tautan Lihat selengkapnya muncul sejajar pada baris terakhir hanya jika teks benar-benar terpotong. Bagian ini ditulis untuk memastikan pengguna dapat membaca konteks awal, memahami bahwa masih ada lanjutan, dan membuka detail tanpa harus menebak. Jika teks akhirnya muat dalam tiga baris atau kurang, tautan tersebut tidak boleh muncul.",
    artwork: "decor",
    likes: 19,
    dislikes: 0,
    comments: 4,
    imageCount: 3,
    isFollowing: true,
    isNearby: true,
    isPromotion: false,
  },
  {
    id: "rani-decor-1",
    author: "Rania Putri",
    handle: "@raniadekor",
    createdAt: "3 jam lalu",
    category: "Dekorasi",
    body: "Senang banget melihat hasil dekorasi acara kemarin. Warnanya sesuai permintaan dan suasananya terasa hangat. Detail kecil memang bisa membuat momen terasa lebih istimewa.",
    artwork: "decor",
    likes: 1240,
    dislikes: 7,
    comments: 18,
    imageCount: 3,
    isFollowing: true,
    isNearby: true,
    isPromotion: false,
  },
  {
    id: "alya-wedding-1",
    author: "Alya Wedding",
    handle: "@alyawedding",
    createdAt: "5 jam lalu",
    category: "Pernikahan",
    body: "Terima kasih sudah mempercayakan hari spesial ini kepada kami. Semoga setiap momennya selalu menjadi kenangan baik untuk keluarga.",
    artwork: "wedding",
    likes: 856,
    dislikes: 4,
    comments: 26,
    imageCount: 4,
    isFollowing: true,
    isNearby: true,
    isPromotion: false,
  },
  {
    id: "dapur-rasa-1",
    author: "Dapur Rasa Catering",
    handle: "@dapurrasa",
    createdAt: "Kemarin",
    category: "Katering",
    body: "Menu prasmanan keluarga yang paling sering dipesan kembali hadir. Cocok untuk acara hangat bersama orang-orang terdekat.",
    artwork: "catering",
    likes: 612,
    dislikes: 3,
    comments: 94,
    imageCount: 2,
    isFollowing: false,
    isNearby: false,
    isPromotion: true,
  },
  {
    id: "mawar-decor-1",
    author: "Mawar Decor",
    handle: "@mawardecor",
    createdAt: "2 hari lalu",
    category: "Dekorasi",
    body: "Sedikit sentuhan bunga dan warna hangat bisa membuat ruang sederhana terasa lebih akrab. Ini salah satu palet favorit kami.",
    artwork: "decor",
    likes: 642,
    dislikes: 3,
    comments: 12,
    imageCount: 2,
    isFollowing: false,
    isNearby: true,
    isPromotion: false,
  },
  {
    id: "nada-di-hati-1",
    author: "Nada di Hati",
    handle: "@nadadihati",
    createdAt: "3 hari lalu",
    category: "Musik & hiburan",
    body: "Musik akustik yang lembut untuk menemani momen penting. Bisa disesuaikan dengan suasana dan alur acara.",
    artwork: "music",
    likes: 381,
    dislikes: 1,
    comments: 9,
    imageCount: 1,
    isFollowing: true,
    isNearby: false,
    isPromotion: false,
  },
  ...PROFILE_POSTS,
];

function artworkForCategory(category: string): PostArtwork {
  if (category === "Pernikahan" || category === "Ulang tahun") return "wedding";
  if (category === "Katering") return "catering";
  if (category === "Musik & hiburan") return "music";
  if (category === "Fotografi") return "photography";
  return "decor";
}

export function PostsPage() {
  const { query, setQuery, setSubPageHeader } = useGlobalSearch();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") ?? "";
  const selectedPostId = searchParams.get("post");
  const [posts, setPosts] = useState(INITIAL_POSTS);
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
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [trackedPostId, setTrackedPostId] = useState<string | null>(null);
  const selectedPost = posts.find((post) => post.id === selectedPostId) ?? null;
  const activeFilterLabel =
    selectedCategories.length > 1
      ? "Custom"
      : selectedCategories[0] ?? exploreFilter;
  const sortLabel = sortOrder === "newest" ? "Terbaru" : "Terlama";
  if (selectedPost && selectedPost.id !== trackedPostId) {
    setTrackedPostId(selectedPost.id);
    setRecentlyViewedIds((current) => [
      selectedPost.id,
      ...current.filter((id) => id !== selectedPost.id),
    ].slice(0, 5));
  }
  const recentlyViewedPosts = recentlyViewedIds
    .map((id) => posts.find((post) => post.id === id))
    .filter((post): post is FeedPostData => post !== undefined);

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

  const visiblePosts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id");

    return posts.filter((post) => {
      const matchesFeed = feedTab === "for-you" || post.isFollowing;
      const matchesQuery =
        !term ||
        `${post.author} ${post.handle} ${post.category} ${post.body}`
          .toLocaleLowerCase("id")
          .includes(term);
      const matchesExplore =
        exploreFilter === "Semua" ||
        exploreFilter === "Populer" ||
        (exploreFilter === "Terdekat" && post.isNearby) ||
        (exploreFilter === "Promo" && post.isPromotion);
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.some((category) => category === post.category);

      return matchesFeed && matchesQuery && matchesExplore && matchesCategory;
    }).sort((first, second) => {
      if (exploreFilter === "Populer") return second.likes - first.likes;
      return sortOrder === "newest"
        ? posts.indexOf(first) - posts.indexOf(second)
        : posts.indexOf(second) - posts.indexOf(first);
    });
  }, [exploreFilter, feedTab, posts, query, selectedCategories, sortOrder]);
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

  function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draftBody.trim();
    if (!body) return;

    const post: FeedPostData = {
      id: `post-${Date.now()}`,
      author: "Sahabat Narakarsa",
      handle: "@sahabat",
      createdAt: "Baru saja",
      category: draftCategory,
      body,
      artwork: artworkForCategory(draftCategory),
      likes: 0,
      dislikes: 0,
      comments: 0,
      imageCount: 0,
      isFollowing: false,
      isNearby: false,
      isPromotion: false,
    };

    setPosts((current) => [post, ...current]);
    setExploreFilter("Semua");
    setSelectedCategories([]);
    setSortOrder("newest");
    setQuery("");
    setDraftBody("");
    setIsComposerOpen(false);
  }

  return (
    <>
      <div>
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
          <section aria-label={selectedPost ? "Detail postingan" : "Feed postingan"} className="min-w-0">
            {selectedPost ? (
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
                  {visiblePosts.length > 0 ? (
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
            recentlyViewedPosts={recentlyViewedPosts}
            onTopicChange={handleSidebarTopicChange}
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
              <Button type="submit" disabled={!draftBody.trim()}>
                Bagikan
              </Button>
            </div>
          </div>
        </form>
      </BottomDrawer>}
    </>
  );
}
