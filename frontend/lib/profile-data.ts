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
  businessHours: { days: string; hours: string }[];
  socialMedia: { name: string; url: string }[];
  services: ProfileService[];
  stats: {
    posts: string;
    customers: string;
    rating: string;
    followers: string;
    following: string;
  };
  isVerified: boolean;
  isOpen: boolean;
}

export interface BusinessProfilePost extends FeedPostData {
  source: "business" | "review";
  taggedVendor?: string;
}

export interface ProfileService {
  id: string;
  name: string;
  detail: string;
  category: string;
  price: string;
}
