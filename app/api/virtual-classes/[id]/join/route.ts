import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth/sessions";
import connectDB from "@/lib/db/mongodb";
import VirtualClass from "@/lib/db/models/VirtualClass";
import Enrollment from "@/lib/db/models/Enrollment";
import Attendence from "@/lib/db/models/Attendence";
import { Types } from "mongoose";

// POST /api/virtual-classes/[id]/join — student joins; must be enrolled in the course
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

        const { id: classId } = await params;
        await connectDB();

        const vc = await VirtualClass.findById(classId);
        if (!vc) return NextResponse.json({ error: "Virtual class not found." }, { status: 404 });
        if (vc.status !== "live") {
            return NextResponse.json({ error: "This class is not currently live." }, { status: 400 });
        }

        // Students must be enrolled in the course that this class belongs to
        if (payload.roleName === "student") {
            const enrollment = await Enrollment.findOne({
                student_id: new Types.ObjectId(payload.userId),
                course_id: vc.course_id,
                status: { $ne: "dropped" },
            }).lean();

            if (!enrollment) {
                return NextResponse.json(
                    { error: "Access denied. You are not enrolled in this course." },
                    { status: 403 }
                );
            }
        }

        // Determine attendance status: late if joining 5+ minutes after scheduled start
        const scheduledStart = new Date(vc.scheduled_start);
        const now = new Date();
        const minutesSinceStart = (now.getTime() - scheduledStart.getTime()) / (1000 * 60);
        const attendanceStatus: "present" | "late" = minutesSinceStart > 5 ? "late" : "present";

        // Upsert attendance (only if not already marked present — don't downgrade present to late)
        const existing = await Attendence.findOne({
            class_id: new Types.ObjectId(classId),
            student_id: new Types.ObjectId(payload.userId),
        });

        if (!existing) {
            await Attendence.create({
                class_id: new Types.ObjectId(classId),
                student_id: new Types.ObjectId(payload.userId),
                status: attendanceStatus,
                marked_at: now,
            });
        }

        return NextResponse.json({
            message: "Joined successfully.",
            attendanceStatus: existing ? existing.status : attendanceStatus,
            meetingLink: vc.meeting_link,
        });
    } catch (err) {
        console.error("[JOIN-CLASS POST]", err);
        return NextResponse.json({ error: "Failed to join class." }, { status: 500 });
    }
}
