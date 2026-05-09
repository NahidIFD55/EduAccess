import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth/sessions";
import {
    getClassById,
    updateVirtualClass,
    isStudentEnrolledInClass,
} from "@/lib/services/class.service";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) {
            return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
        }

        const { id } = await params;
        const virtualClass = await getClassById(id);
        if (!virtualClass) {
            return NextResponse.json({ error: "Virtual class not found." }, { status: 404 });
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const teacherIdStr = (virtualClass.teacher_id as any)?._id?.toString()
            ?? virtualClass.teacher_id?.toString();

        if (payload.roleName === "admin") {
            // Admins can access any class
        } else if (payload.roleName === "teacher") {
            // Teachers can only access their own classes
            if (teacherIdStr !== payload.userId) {
                return NextResponse.json({ error: "Access denied. You can only view classes you created." }, { status: 403 });
            }
        } else {
            // Students can only access classes for their enrolled courses
            const enrolled = await isStudentEnrolledInClass(id, payload.userId);
            if (!enrolled) {
                return NextResponse.json({ error: "Access denied. You are not enrolled in this course." }, { status: 403 });
            }
        }

        return NextResponse.json({ virtualClass });
    } catch (err) {
        console.error("[VIRTUAL-CLASS GET]", err);
        return NextResponse.json({ error: "Failed to fetch virtual class." }, { status: 500 });
    }
}

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getTokenFromRequest(req);
        if (!payload) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

        const { id } = await params;
        const body = await req.json();
        const isAdmin = payload.roleName === "admin";
        const updated = await updateVirtualClass(id, body, payload.userId, isAdmin);
        if (!updated) return NextResponse.json({ error: "Virtual class not found." }, { status: 404 });
        return NextResponse.json({ message: "Virtual class updated.", virtualClass: updated });
    } catch (err: unknown) {
        if (err instanceof Error && err.message === "FORBIDDEN") {
            return NextResponse.json({ error: "Permission denied." }, { status: 403 });
        }
        console.error("[VIRTUAL-CLASS PUT]", err);
        return NextResponse.json({ error: "Failed to update virtual class." }, { status: 500 });
    }
}
