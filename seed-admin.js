const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
const dotenv = require("dotenv");

// Load .env.local
dotenv.config({ path: path.join(__dirname, ".env.local") });

async function seedAdmin() {
  const MONGODB_URI = process.env.MONGODB_URI;
  
  if (!MONGODB_URI) {
    console.error("❌ MONGODB_URI not found in .env.local");
    process.exit(1);
  }

  // Hardcoded Admin Details
  const adminFullName = "System Admin";
  const adminEmail = "admin@eduaccess.com";
  const adminPassword = "AdminPassword123!"; // They can change this later

  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log("✅ Connected to MongoDB!");

    // Define schemas identical to the real models to bypass Next.js compilation issues
    const RoleSchema = new mongoose.Schema({ role_name: String });
    const Role = mongoose.models.Role || mongoose.model("Role", RoleSchema);

    const UserSchema = new mongoose.Schema({
      full_name: String,
      email: String,
      password_hash: String,
      role_id: mongoose.Schema.Types.ObjectId,
      approval_status: String,
      status: String,
      is_banned: Boolean,
      gender: String,
      notification_preferences: {
        course_updates: Boolean,
        forum_mentions: Boolean,
        live_classes: Boolean,
      }
    });
    const User = mongoose.models.User || mongoose.model("User", UserSchema);

    // 1. Ensure admin role exists
    console.log("⏳ Checking for 'admin' role...");
    let adminRole = await Role.findOne({ role_name: "admin" });
    if (!adminRole) {
      console.log("   Creating 'admin' role...");
      adminRole = await Role.create({ role_name: "admin" });
    }

    // 2. Check if admin user already exists
    console.log(`⏳ Checking if user ${adminEmail} already exists...`);
    let adminUser = await User.findOne({ email: adminEmail });
    
    if (adminUser) {
      console.log("⚠️ Admin user already exists! Updating their role to admin just in case.");
      adminUser.role_id = adminRole._id;
      adminUser.approval_status = "approved";
      await adminUser.save();
      console.log(`✅ Admin account is ready to use!`);
    } else {
      console.log("   Creating new admin user...");
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPassword, salt);

      // Create user
      adminUser = await User.create({
        full_name: adminFullName,
        email: adminEmail,
        password_hash: hashedPassword,
        role_id: adminRole._id,
        approval_status: "approved",
        status: "active",
        is_banned: false,
        gender: "other",
        notification_preferences: {
          course_updates: true,
          forum_mentions: true,
          live_classes: true,
        }
      });
      console.log(`✅ New Admin account successfully created!`);
    }

    console.log("\n=========================================");
    console.log("🎉 ADMIN ACCOUNT DETAILS 🎉");
    console.log("=========================================");
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log("=========================================\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.cause) console.error("Cause:", error.cause.message);
    process.exit(1);
  }
}

seedAdmin();
