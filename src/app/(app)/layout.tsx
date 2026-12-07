import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { RealtimeSyncProvider } from "@/components/realtime-sync-provider";
import { getProfile, requireUser } from "@/lib/auth";
import { getQuickAddData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Resumen",
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const [profile, quickAdd] = await Promise.all([
    getProfile(user.id),
    getQuickAddData(user.id),
  ]);

  const name =
    profile?.full_name?.trim() ||
    user.email?.split("@")[0] ||
    "Usuario";

  return (
    <RealtimeSyncProvider userId={user.id}>
      <AppShell
        user={{
          name,
          email: user.email ?? "",
          currency: profile?.currency ?? "USD",
        }}
        quickAdd={quickAdd}
      >
        {children}
      </AppShell>
    </RealtimeSyncProvider>
  );
}
