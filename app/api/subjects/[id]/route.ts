import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import Subjects from "@/lib/db/models/Subjects";
import { getTokenFromRequest } from "@/lib/auth/sessions";

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
        if (!["teacher", "admin"].includes(payload.roleName)) {
            return NextResponse.json({ error: "Only teachers and admins can delete subjects." }, { status: 403 });
        }

        const resolvedParams = await params;
        const id = resolvedParams.id;

        if (!id) {
            return NextResponse.json({ error: "Subject ID is required." }, { status: 400 });
        }

        await connectDB();
        const deletedSubject = await Subjects.findByIdAndDelete(id);

        if (!deletedSubject) {
            return NextResponse.json({ error: "Subject not found." }, { status: 404 });
        }

        return NextResponse.json({ message: "Subject deleted successfully." }, { status: 200 });
    } catch (err) {
        console.error("[SUBJECTS DELETE]", err);
        return NextResponse.json({ error: "Failed to delete subject." }, { status: 500 });
    }
}
