"use client";

import { useEffect, useState, use, useRef } from "react";
import { toast } from "react-toastify";
import { BiBook, BiGroup, BiArrowBack, BiUser, BiSend, BiLink, BiImage, BiFile, BiPaperclip, BiX } from "react-icons/bi";
import Link from "next/link";
import { useCurrentUser } from "@/hooks/useCurrentUser";

// ─── Discussion Feed Component ────────────────────────────────────────────────
function DiscussionFeed({ groupId, members }: { groupId: string, members: any[] }) {
  const { user } = useCurrentUser();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Post state
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentType, setAttachmentType] = useState("");
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/study-group/${groupId}/posts`)
      .then(res => res.json())
      .then(data => setPosts(data.posts || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [groupId]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !attachmentUrl) return;
    
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/study-group/${groupId}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, attachment_url: attachmentUrl, attachment_type: attachmentType })
      });
      if (!res.ok) throw new Error("Failed to post");
      const data = await res.json();
      setPosts([data.post, ...posts]);
      setContent("");
      setAttachmentUrl("");
      setAttachmentType("");
      setShowAttachMenu(false);
    } catch (err) {
      toast.error("Failed to create post.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Determine basic type
    let type = "document";
    if (file.type.startsWith("image/")) type = "image";
    else if (file.type.startsWith("video/")) type = "video";
    else if (file.type === "application/pdf") type = "pdf";

    // Re-use resources upload endpoint
    const form = new FormData();
    form.append("file", file);
    form.append("resource_type", type);

    try {
      const res = await fetch("/api/resources/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setAttachmentUrl(data.url);
      setAttachmentType(type);
      setShowAttachMenu(false);
    } catch (err) {
      toast.error("Failed to upload file. Please try again.");
    }
  };

  const renderAttachment = (url: string, type: string) => {
    if (!url) return null;
    if (type === "image") {
      return (
        <div className="mt-3 rounded-xl overflow-hidden border border-zinc-200 bg-zinc-50 max-h-64 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="attachment" className="w-auto h-full max-h-64 object-contain" />
        </div>
      );
    }
    if (type === "video") {
      return (
        <div className="mt-3 rounded-xl overflow-hidden border border-zinc-200 bg-black max-w-md">
          <video src={url} controls className="w-full" />
        </div>
      );
    }
    if (type === "pdf") {
      return (
        <div className="mt-3 inline-flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 w-full max-w-md hover:bg-zinc-100 transition">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 text-red-600">
            <BiFile className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-zinc-900">PDF Document</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">Click to view</a>
          </div>
        </div>
      );
    }
    // Default link or unknown file
    return (
      <div className="mt-3 inline-flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 w-full max-w-md hover:bg-zinc-100 transition">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-indigo-100 text-indigo-600">
          <BiLink className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-zinc-900 truncate">{url}</p>
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">Open resource</a>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[700px] bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
        <h2 className="font-bold text-zinc-900">Discussion Board</h2>
        <p className="text-xs text-zinc-500">Share your thoughts and resources</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 flex flex-col-reverse">
        {loading ? (
          <div className="flex justify-center p-10"><div className="animate-spin text-zinc-400 border-2 border-r-transparent border-zinc-400 rounded-full w-6 h-6"></div></div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20 text-zinc-400 text-sm">
            No posts yet. Start the conversation!
          </div>
        ) : (
          posts.map(post => {
            const isMe = user && post.author._id === user.id;
            return (
              <div key={post._id} className={`flex gap-3 max-w-[85%] ${isMe ? 'self-end flex-row-reverse' : 'self-start'}`}>
                <div className="w-8 h-8 rounded-full bg-zinc-100 border border-zinc-200 flex shrink-0 items-center justify-center text-zinc-500">
                  <BiUser className="w-4 h-4" />
                </div>
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <span className="text-[11px] font-medium text-zinc-500 mb-1 px-1">
                    {post.author.full_name} • {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                  <div className={`p-3.5 rounded-2xl text-sm shadow-sm ${isMe ? 'bg-zinc-900 text-white rounded-tr-none' : 'bg-zinc-50 border border-zinc-200 text-zinc-800 rounded-tl-none'}`}>
                    {post.content && <div className="whitespace-pre-wrap">{post.content}</div>}
                    {renderAttachment(post.attachment_url, post.attachment_type)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="p-4 border-t border-zinc-100 bg-white">
        {attachmentUrl && (
          <div className="flex items-center gap-2 mb-3 bg-zinc-50 px-3 py-2 rounded-lg border border-zinc-200 w-fit max-w-full">
            <span className="text-xs text-zinc-600 truncate flex-1">Attached: {attachmentUrl}</span>
            <button onClick={() => setAttachmentUrl("")} className="text-zinc-400 hover:text-red-500 shrink-0"><BiX /></button>
          </div>
        )}
        <form onSubmit={handlePost} className="relative flex items-end gap-2">
          <div className="relative flex-1 bg-zinc-50 border border-zinc-200 rounded-2xl overflow-visible focus-within:border-zinc-400 focus-within:bg-white transition-colors">
            <textarea
              rows={2}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Share a thought or resource..."
              className="w-full bg-transparent px-4 py-3 text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none resize-none"
            />
            <div className="absolute bottom-2 right-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAttachMenu(!showAttachMenu)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-200 transition"
                >
                  <BiPaperclip className="w-5 h-5" />
                </button>
                {showAttachMenu && (
                  <div className="absolute bottom-full right-0 mb-2 w-48 bg-white rounded-xl shadow-xl border border-zinc-100 overflow-hidden z-10">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 text-left">
                      <BiFile className="w-4 h-4 text-zinc-400" /> Upload File
                    </button>
                    <button type="button" onClick={() => {
                      const url = prompt("Enter Link URL:");
                      if (url) { setAttachmentUrl(url); setAttachmentType("link"); setShowAttachMenu(false); }
                    }} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 text-left border-t border-zinc-50">
                      <BiLink className="w-4 h-4 text-zinc-400" /> Add Link
                    </button>
                  </div>
                )}
                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting || (!content.trim() && !attachmentUrl)}
            className="shrink-0 w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <BiSend className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}


// ─── Main Page ────────────────────────────────────────────────────────────────
export default function StudyGroupRoom({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const [data, setData] = useState<{ group: any, members: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/study-group/${groupId}`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to load group details.");
        return res.json();
      })
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [groupId]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <div className="animate-spin text-zinc-500 border-2 border-r-transparent border-zinc-500 rounded-full w-8 h-8"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center">
        <p className="text-zinc-400 mb-4">{error || "Group not found."}</p>
        <Link href="/dashboard/study-groups" className="text-indigo-500 hover:underline font-medium">
          Return to Study Groups
        </Link>
      </div>
    );
  }

  const { group, members } = data;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Header */}
      <div>
        <Link href="/dashboard/study-groups" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-800 transition-colors mb-4">
          <BiArrowBack className="w-4 h-4" /> Back to Groups
        </Link>
        <div className="flex items-start justify-between gap-4 p-6 bg-gradient-to-r from-zinc-900 to-zinc-800 rounded-2xl shadow-lg relative overflow-hidden">
           <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
             <BiGroup className="w-48 h-48 rotate-12" />
           </div>
           <div className="relative z-10">
             <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">{group.group_name}</h1>
             <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-zinc-300">
               <span className="flex items-center gap-1.5 bg-zinc-800/80 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-zinc-700/50 text-white shadow-sm">
                 <BiBook className="text-indigo-400" /> {group.course_id?.title}
               </span>
               <span className="flex items-center gap-1.5 bg-zinc-800/80 backdrop-blur-sm px-3.5 py-1.5 rounded-full border border-zinc-700/50 text-white shadow-sm">
                 <BiGroup className="text-emerald-400" /> {members.length} members
               </span>
             </div>
           </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Main Feed Column */}
        <div className="order-2 lg:order-1">
          <DiscussionFeed groupId={groupId} members={members} />
        </div>

        {/* Sidebar Column */}
        <div className="order-1 lg:order-2 space-y-4 bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm">
          <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
            <BiUser className="text-zinc-400" /> Group Members
          </h2>
          {members.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-4">No members found.</p>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {members.map((m) => (
                <div key={m._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 transition border border-transparent hover:border-zinc-100">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex shrink-0 items-center justify-center text-indigo-600">
                    <BiUser className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-zinc-900 text-sm truncate">
                      {m.user_id?.full_name || "Unknown User"}
                    </h3>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                      {m.user_id?.email || "No email"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}