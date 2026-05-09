import { NextResponse } from "next/server";
import connectDB from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import crypto from "crypto";
import nodemailer from "nodemailer";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await connectDB();

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      // Return 200 even if user doesn't exist for security reasons (prevents email enumeration)
      return NextResponse.json({ message: "If an account exists, an email was sent." });
    }

    // Generate a 6-digit numeric OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    
    // Set expiration to 15 minutes from now
    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15);

    user.resetPasswordOTP = otp;
    user.resetPasswordExpires = expires;
    await user.save();

    // Check SMTP config
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
      console.error("CRITICAL: SMTP_EMAIL or SMTP_PASSWORD is not configured in .env.local");
      return NextResponse.json(
        { error: "Email service is not configured on the server. Please contact support." },
        { status: 500 }
      );
    }

    // Configure Nodemailer
    const transporter = nodemailer.createTransport({
      service: "gmail", // Assuming Gmail, as it's the most common for App Passwords
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    // Send the email
    const mailOptions = {
      from: `"EduAccess Platform" <${process.env.SMTP_EMAIL}>`,
      to: user.email,
      subject: "Password Reset Code - EduAccess",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <h2 style="color: #4f46e5; text-align: center;">EduAccess Platform</h2>
          <p>Hello ${user.full_name},</p>
          <p>You requested a password reset. Please use the following 6-digit code to reset your password. This code will expire in 15 minutes.</p>
          <div style="text-align: center; margin: 30px 0;">
            <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1f2937; background-color: #f3f4f6; padding: 10px 20px; border-radius: 8px;">
              ${otp}
            </span>
          </div>
          <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
          <p style="margin-top: 40px; font-size: 12px; color: #6b7280; text-align: center;">
            &copy; ${new Date().getFullYear()} EduAccess Platform. All rights reserved.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ message: "If an account exists, an email was sent." });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "An error occurred while processing your request." },
      { status: 500 }
    );
  }
}
