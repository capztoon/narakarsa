import { Suspense } from "react";
import { AuthPageTemplate } from "@/components/4_templates";
import VerifyEmailPage from "@/components/5_pages/VerifyEmailPage";

type SearchParams = Record<string, string | string[] | undefined>;

async function VerifyEmailContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const initialEmail = typeof params.email === "string" ? params.email : "";

  return (
    <VerifyEmailPage
      initialEmail={initialEmail}
      emailSent={params.sent !== "0"}
    />
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <AuthPageTemplate>
          <p className="py-8 text-center text-sm text-on-surface-muted">Memuat verifikasi...</p>
        </AuthPageTemplate>
      }
    >
      <VerifyEmailContent searchParams={searchParams} />
    </Suspense>
  );
}
