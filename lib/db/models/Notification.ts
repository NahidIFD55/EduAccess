import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface INotification extends Document {
    user_id: Types.ObjectId;
    type: "class_started" | "class_scheduled" | "general";
    title: string;
    message: string;
    link?: string;
    is_read: boolean;
    createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
    {
        user_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        type: {
            type: String,
            enum: ["class_started", "class_scheduled", "general"],
            default: "general",
        },
        title: { type: String, required: true },
        message: { type: String, required: true },
        link: { type: String },
        is_read: { type: Boolean, default: false },
    },
    { timestamps: true }
);

NotificationSchema.index({ user_id: 1, is_read: 1, createdAt: -1 });

const Notification: Model<INotification> =
    mongoose.models.Notification ||
    mongoose.model<INotification>("Notification", NotificationSchema);

export default Notification;
