import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth/sessions";
import connectDB from "@/lib/db/mongodb";
import VirtualClass from "@/lib/db/models/VirtualClass";
import Enrollment from "@/lib/db/models/Enrollment";
import Attendence from "@/lib/db/models/Attendence";
import { endClassSession } from "@/lib/services/class.service";
import { Types } from "mongoose";

// POST /api/virtual-classes/[id]/end — teacher ends the class and marks absentees (must be owner)
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
        if (!["teacher", "admin"].includes(payload.roleName)) {
            return NextResponse.json({ error: "Only teachers and admins can end a class." }, { status: 403 });
        }

        const { id: classId } = await params;
        await connectDB();

        const vc = await VirtualClass.findById(classId);
        if (!vc) return NextResponse.json({ error: "Virtual class not found." }, { status: 404 });

        // Ownership check: teachers can only end their own classes
        if (payload.roleName === "teacher" && vc.teacher_id.toString() !== payload.userId) {
            return NextResponse.json(
                { error: "Access denied. You can only end classes you created." },
                { status: 403 }
            );
        }

        if (vc.status !== "live") return NextResponse.json({ error: "Class is not currently live." }, { status: 400 });

        // End the session
        await endClassSession(classId);

        // Find all active enrollments for this course
        const enrollments = await Enrollment.find({ course_id: vc.course_id, status: "active" }).lean();

        // Find who already has an attendance record (present or late)
        const existingAttendance = await Attendence.find({ class_id: new Types.ObjectId(classId) }).lean();
        const attendedStudentIds = new Set(existingAttendance.map(a => a.student_id.toString()));

        // Mark absent for all who didn't join
        const absentOps = enrollments
            .filter(e => !attendedStudentIds.has(e.student_id.toString()))
            .map(e => ({
                updateOne: {
                    filter: { class_id: new Types.ObjectId(classId), student_id: e.student_id },
                    update: { $set: { status: "absent" as const, marked_at: new Date() } },
                    upsert: true,
                }
            }));

        if (absentOps.length > 0) {
            await Attendence.bulkWrite(absentOps);
        }

        return NextResponse.json({
            message: "Class ended. Absentees have been marked.",
            absentCount: absentOps.length,
            presentCount: attendedStudentIds.size,
        });
    } catch (err) {
        console.error("[END-CLASS POST]", err);
        return NextResponse.json({ error: "Failed to end class." }, { status: 500 });
    }
}
