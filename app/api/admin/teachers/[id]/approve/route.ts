import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import { getTokenFromRequest } from "@/lib/auth/sessions";

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload || payload.roleName !== "admin") {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        const resolvedParams = await params;
        const teacherId = resolvedParams.id;
        const { status } = await req.json();

        if (!["approved", "rejected"].includes(status)) {
            return NextResponse.json({ error: "Invalid status." }, { status: 400 });
        }

        await connectDB();

        const user = await User.findByIdAndUpdate(
            teacherId,
            { approval_status: status },
            { new: true }
        ).select("-password_hash");

        if (!user) {
            return NextResponse.json({ error: "User not found." }, { status: 404 });
        }

        return NextResponse.json({ message: `Teacher ${status} successfully.`, user });
    } catch (err) {
        console.error("[UPDATE TEACHER STATUS]", err);
        return NextResponse.json({ error: "Failed to update teacher status." }, { status: 500 });
    }
}
