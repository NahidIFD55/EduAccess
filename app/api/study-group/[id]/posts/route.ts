import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import StudyGroupPost from "@/lib/db/models/StudyGroupPost";
import StudyGroupMember from "@/lib/db/models/StudyGroupMember";
import User from "@/lib/db/models/User";
import { getTokenFromRequest } from "@/lib/auth/sessions";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const resolvedParams = await params;
        const groupId = resolvedParams.id;

        await connectDB();

        // Check if user is a member (or admin)
        const isMember = await StudyGroupMember.findOne({ group_id: groupId, user_id: payload.userId });
        if (!isMember && payload.roleName !== "admin") {
            return NextResponse.json({ error: "Access denied. Not a member." }, { status: 403 });
        }

        const posts = await StudyGroupPost.find({ group_id: groupId })
            .sort({ createdAt: -1 })
            .populate("author", "full_name email")
            .lean();

        return NextResponse.json({ posts });
    } catch (err) {
        console.error("[GROUP POSTS GET]", err);
        return NextResponse.json({ error: "Failed to load posts." }, { status: 500 });
    }
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const resolvedParams = await params;
        const groupId = resolvedParams.id;

        const body = await req.json();
        const { content, attachment_url, attachment_type } = body;

        if (!content?.trim() && !attachment_url) {
            return NextResponse.json({ error: "Post cannot be empty." }, { status: 400 });
        }

        await connectDB();

        // Must be a member to post
        const isMember = await StudyGroupMember.findOne({ group_id: groupId, user_id: payload.userId });
        if (!isMember && payload.roleName !== "admin") {
            return NextResponse.json({ error: "Access denied. Not a member." }, { status: 403 });
        }

        const newPost = await StudyGroupPost.create({
            group_id: groupId,
            author: payload.userId,
            content: content || "",
            attachment_url,
            attachment_type,
        });

        // Populate author before returning
        await newPost.populate("author", "full_name email");

        return NextResponse.json({ message: "Post created", post: newPost }, { status: 201 });
    } catch (err) {
        console.error("[GROUP POSTS POST]", err);
        return NextResponse.json({ error: "Failed to create post." }, { status: 500 });
    }
}
