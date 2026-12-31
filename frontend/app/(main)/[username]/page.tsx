import { Suspense } from "react";
import { ProfilePage } from "@/components/5_pages";
import { SubPageTemplate } from "@/components/4_templates/SubPageTemplate";

interface UserProfilePageProps {
  params: Promise<{ username: string }>;
}

async function UserProfileContent({ params }: UserProfilePageProps) {
  const { username } = await params;
  return (
    <SubPageTemplate
      title="Profil"
      subtitle="Lihat profil dan aktivitas pengguna."
      fallbackHref="/"
    >
      <ProfilePage username={username} />
    </SubPageTemplate>
  );
}

export default function UserProfilePage({ params }: UserProfilePageProps) {
  return (
    <Suspense
      fallback={
        <p className="py-8 text-center text-sm text-on-surface-muted" role="status">
          Memuat profil Anda...
        </p>
      }
    >
      <UserProfileContent params={params} />
    </Suspense>
  );
}