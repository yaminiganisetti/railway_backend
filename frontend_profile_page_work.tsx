import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Save, UserCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { getStoredUser, setStoredUser, type StoredUser } from "@/lib/store/auth";

const EXAMS = ["RRB NTPC", "RRB Group D", "RRB JE", "ALP", "Technician"];
const CATEGORIES = ["UR", "OBC", "SC", "ST", "EWS"] as const;
type CategoryValue = (typeof CATEGORIES)[number] | "General";

type MeResponse = {
  user: StoredUser;
};

export function ProfilePage() {
  const storedUser = getStoredUser();
  const [form, setForm] = useState({
    name: storedUser?.name ?? "",
    category: (storedUser?.category ?? "UR") as CategoryValue,
    targetExam: storedUser?.targetExam ?? "RRB NTPC",
    avatar: storedUser?.avatar ?? "",
  });

  const meQuery = useQuery({
    queryKey: ["auth", "me", "profile"],
    queryFn: () => api.get<MeResponse>("/auth/me"),
  });

  useEffect(() => {
    const user = meQuery.data?.data.user;
    if (!user) return;
      setForm({
        name: user.name ?? "",
        category: (user.category ?? "UR") as CategoryValue,
        targetExam: user.targetExam ?? "RRB NTPC",
        avatar: user.avatar ?? "",
      });
  }, [meQuery.data]);

  const updateProfile = useMutation({
    mutationFn: () =>
      api.patch<MeResponse>("/auth/me", {
        name: form.name,
        category: form.category,
        targetExam: form.targetExam,
        avatar: form.avatar || undefined,
      }),
    onSuccess: (response) => {
      setStoredUser(response.data.user);
      toast.success("Profile updated.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update profile.");
    },
  });

  const user = meQuery.data?.data.user ?? storedUser;

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-5">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
          <UserCircle size={20} className="text-blue-600" /> My Profile
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Review and update your preparation profile.
        </p>
      </header>

      {meQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white py-16 text-gray-400 shadow-sm">
          <Loader2 size={20} className="animate-spin" /> Loading profile...
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="h-16 w-16 rounded-2xl object-cover" />
                ) : (
                  <span className="text-2xl font-bold">{user?.name?.slice(0, 1) ?? "U"}</span>
                )}
              </div>
              <div>
                <div className="text-lg font-semibold text-gray-900">{user?.name ?? "User"}</div>
                <div className="mt-1 text-sm text-gray-500">{user?.email}</div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-yellow-100 px-2 py-1 font-semibold text-yellow-800">
                    {user?.category ?? "UR"}
                  </span>
                  <span className="rounded-full bg-blue-100 px-2 py-1 font-semibold text-blue-800">
                    {user?.targetExam ?? "RRB NTPC"}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-700">
                    {user?.role ?? "student"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-800">Edit profile</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Full name</label>
                <input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Avatar URL</label>
                <input
                  value={form.avatar}
                  onChange={(event) => setForm((current) => ({ ...current, avatar: event.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Category</label>
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as CategoryValue,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category === "UR" ? "General (UR)" : category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Target exam</label>
                <select
                  value={form.targetExam}
                  onChange={(event) => setForm((current) => ({ ...current, targetExam: event.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {EXAMS.map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => updateProfile.mutate()}
                disabled={updateProfile.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {updateProfile.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save changes
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
