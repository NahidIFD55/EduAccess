"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { BiCheck, BiX, BiUser, BiBriefcase, BiBook } from "react-icons/bi";

export default function AdminApprovalsPage() {
  const [activeTab, setActiveTab] = useState<"teachers" | "courses">("teachers");
  const [pendingTeachers, setPendingTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === "teachers") {
      fetchPendingTeachers();
    }
  }, [activeTab]);

  const fetchPendingTeachers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/teachers");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setPendingTeachers(data.teachers || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: "approved" | "rejected") => {
    try {
      const res = await fetch(`/api/admin/teachers/${id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error("Update failed");
      
      // Remove from list
      setPendingTeachers(prev => prev.filter(t => t._id !== id));
      toast.success(`Teacher ${status} successfully.`);
    } catch (err) {
      toast.error(`Failed to ${status} teacher.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">Approvals Dashboard</h1>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-zinc-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab("teachers")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "teachers" ? "bg-white text-indigo-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-200/50"
          }`}
        >
          <BiUser className="w-4 h-4" /> Teacher Applications
        </button>
        <button
          onClick={() => setActiveTab("courses")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "courses" ? "bg-white text-indigo-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-200/50"
          }`}
        >
          <BiBook className="w-4 h-4" /> Course Approvals
        </button>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden min-h-[50vh]">
        {activeTab === "teachers" && (
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center p-12">
                <div className="animate-spin text-indigo-500 border-2 border-r-transparent border-indigo-500 rounded-full w-8 h-8"></div>
              </div>
            ) : pendingTeachers.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-400">
                  <BiCheck className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-zinc-900">All caught up!</h3>
                <p className="text-zinc-500 mt-1">There are no pending teacher applications to review.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {pendingTeachers.map((teacher) => (
                  <div key={teacher._id} className="p-5 border border-zinc-200 rounded-xl bg-zinc-50/50 hover:border-zinc-300 transition">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-bold text-zinc-900">{teacher.full_name}</h3>
                        <p className="text-sm text-zinc-500">{teacher.email}</p>
                      </div>
                      <span className="bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md">Pending</span>
                    </div>

                    <div className="space-y-3 mb-6 text-sm">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 text-zinc-400"><BiBriefcase className="w-4 h-4" /></div>
                        <div>
                          <p className="text-zinc-900 font-medium">{teacher.qualifications}</p>
                          <p className="text-zinc-500 text-xs">{teacher.experience_years} years of experience</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 text-zinc-400"><BiBook className="w-4 h-4" /></div>
                        <div>
                          <p className="text-zinc-900 font-medium">Subjects</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {teacher.subject_specializations?.map((sub: string, i: number) => (
                              <span key={i} className="bg-zinc-200 text-zinc-700 text-xs px-2 py-0.5 rounded-md">{sub}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleStatusUpdate(teacher._id, "approved")}
                        className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 text-white font-semibold py-2.5 rounded-lg hover:bg-emerald-600 transition shadow-sm"
                      >
                        <BiCheck className="w-5 h-5" /> Approve
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(teacher._id, "rejected")}
                        className="flex-1 flex items-center justify-center gap-2 bg-white text-red-600 border border-red-200 font-semibold py-2.5 rounded-lg hover:bg-red-50 transition shadow-sm"
                      >
                        <BiX className="w-5 h-5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "courses" && (
          <div className="p-16 text-center text-zinc-500">
            Course Approvals interface coming soon.
          </div>
        )}
      </div>
    </div>
  );
}