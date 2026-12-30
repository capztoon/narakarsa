import type { FeedPostData } from "@/components/2_molecules/FeedPostCard";

export interface ProfileData {
  username: string;
  name: string;
  businessName: string;
  category: string;
  location: string;
  bio: string;
  email: string;
  phone: string;
  schedule: string;
  businessHours: { days: string; hours: string }[];
  socialMedia: { name: string; url: string }[];
  stats: {
    posts: string;
    customers: string;
    rating: string;
    followers: string;
    following: string;
  };
  isVerified: boolean;
}

export interface BusinessProfilePost extends FeedPostData {
  source: "business" | "review" | "vendor";
  rating?: number;
  taggedVendor?: string;
}

export interface ProfileService {
  name: string;
  detail: string;
  category: string;
  price: string;
}

export const PROFILE_POSTS: BusinessProfilePost[] = [
  {
    id: "profile-business-post-1",
    source: "business",
    author: "Sahabat Narakarsa",
    handle: "@sahabat",
    createdAt: "3 jam lalu",
    category: "Pernikahan",
    body: "Detail undangan yang sederhana bisa membuat cerita hari istimewa terasa lebih personal. Ini salah satu desain favorit kami.",
    artwork: "wedding",
    likes: 124,
    comments: 8,
    imageCount: 2,
    isFollowing: true,
    isNearby: true,
    isPromotion: false,
  },
  {
    id: "profile-business-review-1",
    source: "review",
    author: "Nadia Putri",
    handle: "@nadiaputri",
    createdAt: "Kemarin",
    category: "Pernikahan",
    body: "Hasil undangannya rapi dan proses revisinya cepat. Desain akhirnya sesuai dengan konsep acara kami.",
    artwork: "wedding",
    likes: 38,
    comments: 4,
    imageCount: 1,
    isFollowing: false,
    isNearby: true,
    isPromotion: false,
    rating: 5,
    taggedVendor: "@sahabat",
  },
  {
    id: "profile-vendor-mention-1",
    source: "vendor",
    author: "Studio Awan",
    handle: "@studioawan",
    createdAt: "2 hari lalu",
    category: "Dekorasi",
    body: "Senang bisa berkolaborasi dengan tim Sahabat Narakarsa untuk menyiapkan detail acara yang hangat dan selaras.",
    artwork: "decor",
    likes: 57,
    comments: 3,
    imageCount: 2,
    isFollowing: true,
    isNearby: false,
    isPromotion: true,
    taggedVendor: "@sahabat",
  },
];

export const PROFILE_SERVICES: ProfileService[] = [
  {
    name: "Undangan digital",
    detail: "Desain personal untuk hari istimewamu",
    category: "Pernikahan",
    price: "Mulai Rp 25.000",
  },
  {
    name: "Undangan cetak",
    detail: "Kertas premium dengan sentuhan khusus",
    category: "Pernikahan",
    price: "Mulai Rp 35.000",
  },
  {
    name: "Stationery acara",
    detail: "Menu, kartu meja, dan signage",
    category: "Acara",
    price: "Mulai Rp 15.000",
  },
];

const DEFAULT_PROFILE: ProfileData = {
  username: "sahabat",
  name: "Sahabat Narakarsa",
  businessName: "Narakarsa Invitation & Wedding Organization",
  category: "Undangan & layanan acara",
  location: "Bandung, Jawa Barat",
  bio: "Membantu merancang undangan dan detail acara yang terasa personal, agar setiap perayaan punya cerita sendiri.",
  email: "halo@narakarsa.id",
  phone: "+62 857 9273 5207",
  schedule: "Senin–Jumat, 09.00–17.00",
  businessHours: [
    { days: "Senin–Jumat", hours: "09.00–17.00" },
    { days: "Sabtu–Minggu", hours: "Tutup" },
  ],
  socialMedia: [],
  stats: {
    posts: "12",
    customers: "38",
    rating: "4,9",
    followers: "248",
    following: "62",
  },
  isVerified: true,
};

export function getProfileData(username: string): ProfileData {
  const normalizedUsername = decodeURIComponent(username).replace(/^@/, "").trim();
  if (!normalizedUsername || normalizedUsername.toLocaleLowerCase("id") === "sahabat") {
    return DEFAULT_PROFILE;
  }

  const name = normalizedUsername
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toLocaleUpperCase("id") + part.slice(1))
    .join(" ");

  return {
    ...DEFAULT_PROFILE,
    username: normalizedUsername,
    name: name || DEFAULT_PROFILE.name,
    businessName: `${name || DEFAULT_PROFILE.name} Events`,
  };
}
