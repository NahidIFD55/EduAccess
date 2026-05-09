"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { BiCalendar, BiDesktop, BiTime, BiUser, BiVideo, BiPlus, BiStop, BiGroup } from "react-icons/bi";
import VirtualClassForm from "./VirtualClassForm";

export type VirtualClass = {
  _id: string;
  class_title: string;
  teacher_id: { full_name: string; _id: string };
  course_id: { title: string; _id: string };
  scheduled_start: string;
  scheduled_end: string;
  meeting_link: string;
  status: "scheduled" | "live" | "completed" | "cancelled";
};

const STATUS_STYLES: Record<string, string> = {
  live: "bg-red-100 text-red-700",
  scheduled: "bg-blue-100 text-blue-700",
  completed: "bg-zinc-100 text-zinc-500",
  cancelled: "bg-orange-100 text-orange-700",
};

// ─── VirtualClassCard ────────────────────────────────────────────────────────
export const VirtualClassCard = ({
  cls,
  role,
  onRefresh,
}: {
  cls: VirtualClass;
  role: string;
  onRefresh: () => void;
}) => {
  const isTeacher = role === "teacher" || role === "admin";
  const start = new Date(cls.scheduled_start);
  const end = new Date(cls.scheduled_end);
  const [actionLoading, setActionLoading] = useState(false);

  const handleGoLive = async () => {
    if (!confirm(`Start "${cls.class_title}" and notify all enrolled students?`)) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/virtual-classes/${cls._id}/go-live`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`✅ Class is now LIVE! ${data.notifiedCount} student(s) have been notified.`);
      onRefresh();
    } catch (e: unknown) {
      toast.error(`Error: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndClass = async () => {
    if (!confirm(`End "${cls.class_title}"? All absent students will be automatically marked.`)) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/virtual-classes/${cls._id}/end`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`✅ Class ended. Present: ${data.presentCount} | Absent: ${data.absentCount}`);
      onRefresh();
    } catch (e: unknown) {
      toast.error(`Error: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoin = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/virtual-classes/${cls._id}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // Open the meeting link
      window.open(cls.meeting_link, "_blank", "noopener,noreferrer");
      if (data.attendanceStatus === "late") {
        toast.warning("⚠️ You joined late (after 5 minutes). Your attendance has been marked as Late.");
      }
    } catch (e: unknown) {
      toast.error(`Error: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-[#0A0A0A] p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800">
          <BiDesktop className="h-5 w-5 text-zinc-300" />
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
            STATUS_STYLES[cls.status] || "bg-zinc-800 text-zinc-300"
          }`}
        >
          {cls.status === "live" ? "● LIVE" : cls.status}
        </span>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white">{cls.class_title}</h3>
        {cls.course_id?.title && (
          <p className="mt-0.5 text-xs text-zinc-400">{cls.course_id.title}</p>
        )}
      </div>

      <div className="space-y-1.5 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <BiUser className="h-3.5 w-3.5 shrink-0" />
          <span>{cls.teacher_id?.full_name || "Unknown Teacher"}</span>
        </div>
        <div className="flex items-center gap-2">
          <BiCalendar className="h-3.5 w-3.5 shrink-0" />
          <span>{start.toLocaleDateString()} · {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div className="flex items-center gap-2">
          <BiTime className="h-3.5 w-3.5 shrink-0" />
          <span>Ends: {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
      </div>

      {/* Action buttons */}
      {cls.status === "completed" || cls.status === "cancelled" ? (
        <div className="space-y-2">
          <button
            disabled
            className="w-full rounded-lg border border-zinc-800 py-2 text-sm text-zinc-500 cursor-not-allowed"
          >
            Class {cls.status === "completed" ? "Ended" : "Cancelled"}
          </button>
          {isTeacher && (
            <a
              href={`/dashboard/virtual-classes/${cls._id}/live`}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
            >
              <BiGroup className="h-3.5 w-3.5" /> View Attendance
            </a>
          )}
        </div>
      ) : isTeacher ? (
        <div className="space-y-2">
          {cls.status === "scheduled" && (
            <button
              onClick={handleGoLive}
              disabled={actionLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 py-2 text-sm font-semibold text-white transition disabled:opacity-60"
            >
              <BiVideo className="h-4 w-4" />
              {actionLoading ? "Starting…" : "🔴 Go Live & Notify Students"}
            </button>
          )}
          {cls.status === "live" && (
            <>
              <a
                href={cls.meeting_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 py-2 text-sm font-semibold text-white transition"
              >
                <BiVideo className="h-4 w-4" /> Open Meeting Room
              </a>
              <button
                onClick={handleEndClass}
                disabled={actionLoading}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 py-2 text-sm font-medium text-zinc-300 transition disabled:opacity-60"
              >
                <BiStop className="h-4 w-4" />
                {actionLoading ? "Ending…" : "End Class & Mark Absent"}
              </button>
              <a
                href={`/dashboard/virtual-classes/${cls._id}/live`}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
              >
                <BiGroup className="h-3.5 w-3.5" /> Live Attendance
              </a>
            </>
          )}
        </div>
      ) : (
        // Student view
        <div>
          {cls.status === "live" ? (
            <button
              onClick={handleJoin}
              disabled={actionLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 py-2 text-sm font-semibold text-white transition disabled:opacity-60"
            >
              <BiVideo className="h-4 w-4" />
              {actionLoading ? "Joining…" : "Join Live Class"}
            </button>
          ) : (
            <button
              disabled
              className="w-full rounded-lg border border-zinc-800 py-2 text-sm text-zinc-500 cursor-not-allowed"
            >
              Waiting for teacher to start…
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ─── VirtualClassList ────────────────────────────────────────────────────────
const VirtualClassList = ({
  role,
  userId,
}: {
  role: string;
  userId?: string;
}) => {
  const [tab, setTab] = useState<"all" | "live" | "scheduled" | "completed">("all");
  const [classes, setClasses] = useState<VirtualClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/virtual-classes");
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
    // Poll every 15s to refresh status (so students see live classes appear)
    const interval = setInterval(fetchClasses, 15000);
    return () => clearInterval(interval);
  }, [fetchClasses]);

  const filtered = classes.filter((c) =>
    tab === "all" ? true : c.status === tab
  );

  const liveCount = classes.filter((c) => c.status === "live").length;

  // Role-specific empty state message
  const emptyMessage =
    role === "student"
      ? "No classes available for your enrolled courses."
      : role === "teacher"
      ? "You haven't scheduled any classes yet."
      : "No classes in this category.";

  return (
    <div className="space-y-6 text-white min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Virtual Classes</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {role === "teacher" || role === "admin"
              ? "Manage and host live classroom sessions"
              : "Join live and upcoming classroom sessions for your enrolled courses"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {liveCount > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-red-900/40 border border-red-500/20 px-3 py-1 text-xs font-bold text-red-500">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              {liveCount} live now
            </span>
          )}
          {(role === "teacher" || role === "admin") && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
            >
              <BiPlus className="w-4 h-4" />
              Schedule Class
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-zinc-800 bg-zinc-900/50 p-1 w-fit shadow-sm">
        {(["all", "live", "scheduled", "completed"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "bg-zinc-800 text-white shadow-sm"
                : "text-zinc-400 hover:bg-zinc-800/50 hover:text-white"
            }`}
          >
            {t}
            {t === "live" && liveCount > 0 && (
              <span className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                {liveCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin text-zinc-500 border-2 border-r-transparent border-zinc-500 rounded-full w-8 h-8"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 py-16 bg-zinc-900/30">
          <BiDesktop className="h-10 w-10 text-zinc-600" />
          <p className="mt-3 text-sm text-zinc-500">{emptyMessage}</p>
          {role === "student" && tab === "all" && (
            <p className="mt-1 text-xs text-zinc-600">
              Enroll in courses to access their virtual classes.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cls) => (
            <VirtualClassCard key={cls._id} cls={cls} role={role} onRefresh={fetchClasses} />
          ))}
        </div>
      )}

      {showForm && (
        <VirtualClassForm
          onClose={() => setShowForm(false)}
          onRefresh={fetchClasses}
          role={role}
          userId={userId}
        />
      )}
    </div>
  );
};

export default VirtualClassList;
