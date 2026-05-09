import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth/sessions";
import connectDB from "@/lib/db/mongodb";
import Notification from "@/lib/db/models/Notification";

// GET /api/notifications — fetch notifications for the logged-in user
export async function GET(req: NextRequest) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

        await connectDB();

        const notifications = await Notification.find({ user_id: payload.userId })
            .sort({ createdAt: -1 })
            .limit(20)
            .lean();

        const unreadCount = await Notification.countDocuments({ user_id: payload.userId, is_read: false });

        return NextResponse.json({ notifications, unreadCount });
    } catch (err) {
        console.error("[NOTIFICATIONS GET]", err);
        return NextResponse.json({ error: "Failed to fetch notifications." }, { status: 500 });
    }
}

// PATCH /api/notifications — mark all as read
export async function PATCH(req: NextRequest) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

        await connectDB();
        await Notification.updateMany({ user_id: payload.userId, is_read: false }, { is_read: true });

        return NextResponse.json({ message: "All notifications marked as read." });
    } catch (err) {
        console.error("[NOTIFICATIONS PATCH]", err);
        return NextResponse.json({ error: "Failed to update notifications." }, { status: 500 });
    }
}
