import { Suspense } from "react";
import { AuthPageTemplate } from "@/components/4_templates";
import ResetPasswordPage from "@/components/5_pages/ResetPasswordPage";

type SearchParams = Record<string, string | string[] | undefined>;

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  return <ResetPasswordPage token={token} />;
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
          <p className="py-8 text-center text-sm text-on-surface-muted">Memuat pemulihan akun...</p>
        </AuthPageTemplate>
      }
    >
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
