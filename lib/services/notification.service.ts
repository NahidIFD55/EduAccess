import connectDB from "@/lib/db/mongodb";
import Notification from "@/lib/db/models/Notification";
import User from "@/lib/db/models/User";
import Role from "@/lib/db/models/Role";
import Enrollment from "@/lib/db/models/Enrollment";
import Course from "@/lib/db/models/Course";
import { Types } from "mongoose";

export async function notifyAdmins(
    title: string,
    message: string,
    link?: string,
    type: "general" | "class_scheduled" | "class_started" = "general"
) {
    try {
        await connectDB();
        const adminRole = await Role.findOne({ role_name: "admin" }).lean();
        if (!adminRole) return;

        const admins = await User.find({ role_id: adminRole._id }).select("_id").lean();
        if (!admins.length) return;

        const notifications = admins.map((admin) => ({
            user_id: admin._id,
            type,
            title,
            message,
            link,
        }));

        await Notification.insertMany(notifications);
    } catch (err) {
        console.error("[notifyAdmins] Error:", err);
    }
}

export async function notifyUser(
    userId: string | Types.ObjectId,
    title: string,
    message: string,
    link?: string,
    type: "general" | "class_scheduled" | "class_started" = "general"
) {
    try {
        await connectDB();
        await Notification.create({
            user_id: new Types.ObjectId(userId.toString()),
            type,
            title,
            message,
            link,
        });
    } catch (err) {
        console.error("[notifyUser] Error:", err);
    }
}

export async function notifyEnrolledStudents(
    courseId: string | Types.ObjectId,
    title: string,
    message: string,
    link?: string,
    type: "general" | "class_scheduled" | "class_started" = "general"
) {
    try {
        await connectDB();
        const enrollments = await Enrollment.find({
            course_id: new Types.ObjectId(courseId.toString()),
            status: "active",
        })
            .select("student_id")
            .lean();

        if (!enrollments.length) return;

        const notifications = enrollments.map((e) => ({
            user_id: e.student_id,
            type,
            title,
            message,
            link,
        }));

        await Notification.insertMany(notifications);
    } catch (err) {
        console.error("[notifyEnrolledStudents] Error:", err);
    }
}

export async function notifyStudentsBySubject(
    subjectId: string | Types.ObjectId,
    title: string,
    message: string,
    link?: string,
    type: "general" | "class_scheduled" | "class_started" = "general"
) {
    try {
        await connectDB();
        // Find all courses with this subject
        const courses = await Course.find({
            subject_id: new Types.ObjectId(subjectId.toString()),
        })
            .select("_id")
            .lean();
        const courseIds = courses.map((c) => c._id);

        if (!courseIds.length) return;

        // Find all unique students enrolled in these courses
        const enrollments = await Enrollment.find({
            course_id: { $in: courseIds },
            status: "active",
        })
            .select("student_id")
            .lean();

        // De-duplicate student IDs
        const studentIds = [...new Set(enrollments.map((e) => e.student_id.toString()))];

        if (!studentIds.length) return;

        const notifications = studentIds.map((id) => ({
            user_id: new Types.ObjectId(id),
            type,
            title,
            message,
            link,
        }));

        await Notification.insertMany(notifications);
    } catch (err) {
        console.error("[notifyStudentsBySubject] Error:", err);
    }
}
