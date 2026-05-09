import { getSessionFromCookies } from "@/lib/auth/sessions";
import { redirect } from "next/navigation";
import VirtualClassList from "@/components/virtual-classes/VirtualClassList";

export default async function TeacherVirtualClassesPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/auth/login");

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <VirtualClassList role="teacher" userId={session.userId} />
    </div>
  );
}
