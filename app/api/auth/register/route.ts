import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import { hashPassword } from "@/lib/auth/passwords";
import { signToken, setSessionCookie } from "@/lib/auth/sessions";
import { ensureRoleExists, ROLES, RoleName } from "@/lib/auth/roles";
import { notifyAdmins } from "@/lib/services/notification.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { full_name, email, password, role = "student", gender = "male", location, qualifications, experience_years, subject_specializations, grade_id } = body;

    // --- Validation ---
    if (!full_name?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        { error: "Full name, email and password are required." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }
    const validRoles = Object.values(ROLES);
    if (!validRoles.includes(role as RoleName)) {
      return NextResponse.json(
        { error: "Invalid role. Must be student, teacher, or admin." },
        { status: 400 }
      );
    }

    if (role === "teacher") {
      if (!qualifications?.trim() || !experience_years || !subject_specializations?.trim()) {
        return NextResponse.json(
          { error: "Teacher profile details are required." },
          { status: 400 }
        );
      }
    } else if (role === "student") {
      if (!grade_id) {
        return NextResponse.json(
          { error: "Grade level is required for students." },
          { status: 400 }
        );
      }
    }

    await connectDB();

    // --- Check duplicate email ---
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // --- Ensure role exists in DB (auto-seed) ---
    const roleDoc = await ensureRoleExists(role as RoleName);

    // --- Create user ---
    const password_hash = await hashPassword(password);
    const isTeacher = role === "teacher";
    const isStudent = role === "student";
    
    const user = await User.create({
      full_name: full_name.trim(),
      email: email.toLowerCase().trim(),
      password_hash,
      role_id: roleDoc._id,
      gender,
      location: location?.trim() || "",
      approval_status: isTeacher ? "pending" : "approved",
      ...(isTeacher && {
        qualifications: qualifications.trim(),
        experience_years: parseInt(experience_years, 10),
        subject_specializations: subject_specializations.split(',').map((s: string) => s.trim()).filter(Boolean),
      }),
      ...(isStudent && {
        grade_id,
      })
    });

    // Notify Admins
    await notifyAdmins(
      "New User Registered",
      `${user.full_name} has joined the platform as a ${roleDoc.role_name}.`,
      "/dashboard/users"
    );

    // --- Sign JWT and set cookie ---
    const token = await signToken({
      userId: (user._id as unknown as string).toString(),
      roleId: (roleDoc._id as unknown as string).toString(),
      roleName: roleDoc.role_name,
      email: user.email,
      fullName: user.full_name,
      gradeId: user.grade_id?.toString(),
      approvalStatus: user.approval_status,
    });

    const response = NextResponse.json(
      {
        message: "Account created successfully.",
        user: {
          id: user._id,
          full_name: user.full_name,
          email: user.email,
          role: roleDoc.role_name,
        },
      },
      { status: 201 }
    );

    setSessionCookie(response, token);
    return response;
  } catch (err: unknown) {
    console.error("[REGISTER]", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
