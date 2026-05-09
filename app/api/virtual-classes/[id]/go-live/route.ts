import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth/sessions";
import connectDB from "@/lib/db/mongodb";
import VirtualClass from "@/lib/db/models/VirtualClass";
import Enrollment from "@/lib/db/models/Enrollment";
import Notification from "@/lib/db/models/Notification";
import { startClassSession } from "@/lib/services/class.service";

// POST /api/virtual-classes/[id]/go-live — teacher starts the class (must be owner)
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
        if (!["teacher", "admin"].includes(payload.roleName)) {
            return NextResponse.json({ error: "Only teachers and admins can start a class." }, { status: 403 });
        }

        const { id: classId } = await params;
        await connectDB();

        const vc = await VirtualClass.findById(classId).populate("course_id", "title");
        if (!vc) return NextResponse.json({ error: "Virtual class not found." }, { status: 404 });

        // Ownership check: teachers can only go-live for their own classes
        if (payload.roleName === "teacher" && vc.teacher_id.toString() !== payload.userId) {
            return NextResponse.json(
                { error: "Access denied. You can only start classes you created." },
                { status: 403 }
            );
        }

        if (vc.status === "live") return NextResponse.json({ error: "Class is already live." }, { status: 400 });

        // Start the session (marks class as "live")
        await startClassSession(classId);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const courseTitle = (vc.course_id as any)?.title || "your course";
        const courseId = vc.course_id.toString();

        // Find all active enrollments for this course
        const enrollments = await Enrollment.find({ course_id: courseId, status: "active" }).lean();
        const studentIds = enrollments.map(e => e.student_id);

        // Create notifications for all enrolled students
        if (studentIds.length > 0) {
            const notifications = studentIds.map(studentId => ({
                user_id: studentId,
                type: "class_started" as const,
                title: "🔴 Live Class Started!",
                message: `"${vc.class_title}" for ${courseTitle} is now live. Join now!`,
                link: `/dashboard/virtual-classes/${classId}/live`,
            }));
            await Notification.insertMany(notifications);
        }

        return NextResponse.json({
            message: "Class is now live. Enrolled students have been notified.",
            notifiedCount: studentIds.length,
        });
    } catch (err) {
        console.error("[GO-LIVE POST]", err);
        return NextResponse.json({ error: "Failed to start class." }, { status: 500 });
    }
}
