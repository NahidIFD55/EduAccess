import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import { getTokenFromRequest } from "@/lib/auth/sessions";

export async function GET(req: NextRequest) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload || payload.roleName !== "admin") {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        await connectDB();

        // Get all pending teachers (approval_status === "pending")
        // We can just get all users who are pending
        const pendingTeachers = await User.find({ approval_status: "pending" })
            .select("-password_hash")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json({ teachers: pendingTeachers });
    } catch (err) {
        console.error("[GET PENDING TEACHERS]", err);
        return NextResponse.json({ error: "Failed to load pending teachers." }, { status: 500 });
    }
}
