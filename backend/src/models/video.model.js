import mongoose from "mongoose";
import { User } from "./user.model.js";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate";

const videoSchema = new mongoose.Schema({
    videoUrl: {
        type: String,
        required:true,
    },
    thumbnail: {
        type: String,
        required:true,
    },
    owner: {
        type: mongoose.Types.ObjectId,
        ref: "User",
        required:true,
        trim: true,
        index: true
    },
    title: { maxlength: 120,
        type: String,
        required:true,
    },
    description: { maxlength: 5000,
        type: String,
    },
    duration: {
        type: Number,
        required:true,
    },
    views: {
        type: Number, 
        default: 0
    },
    isPublished:{
        type : Boolean,
        default:true
    }
},
{
    timestamps:true
})

videoSchema.plugin(mongooseAggregatePaginate)

export const Video = mongoose.model("Video", videoSchema)
