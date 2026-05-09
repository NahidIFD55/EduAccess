import mongoose, { Schema, Document, Model } from "mongoose";

export interface IStudyGroupPost extends Document {
    group_id: mongoose.Types.ObjectId;
    author: mongoose.Types.ObjectId;
    content: string;
    attachment_url?: string;
    attachment_type?: string;
    createdAt: Date;
    updatedAt: Date;
}

const StudyGroupPostSchema = new Schema<IStudyGroupPost>(
    {
        group_id: {
            type: Schema.Types.ObjectId,
            ref: "StudyGroup",
            required: true,
        },
        author: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        attachment_url: {
            type: String,
        },
        attachment_type: {
            type: String,
        },
    },
    { timestamps: true }
);

StudyGroupPostSchema.index({ group_id: 1, createdAt: -1 });

const StudyGroupPost: Model<IStudyGroupPost> =
    mongoose.models.StudyGroupPost ||
    mongoose.model<IStudyGroupPost>("StudyGroupPost", StudyGroupPostSchema);

export default StudyGroupPost;
