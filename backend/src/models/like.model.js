import mongoose, {Schema} from "mongoose";
import { Comment } from "./comment.model.js";
import { Video } from "./video.model.js";
import { User } from "./user.model.js";
import { Tweet } from "./tweet.model.js";

const likeSchema = new mongoose.Schema({
    comment : {
        type : mongoose.Types.ObjectId,
        ref : "Comment"
    },
    video : {
        type : mongoose.Types.ObjectId,
        ref : "Video"
    },
    likedBy : {
        type : mongoose.Types.ObjectId,
        ref : "User"
    },
    tweet : {
        type : mongoose.Types.ObjectId,
        ref : "Tweet"
    }
}, {timestamps : true})

likeSchema.index({ likedBy: 1, video: 1 }, { unique: true, partialFilterExpression: { video: { $exists: true } } })
likeSchema.index({ likedBy: 1, comment: 1 }, { unique: true, partialFilterExpression: { comment: { $exists: true } } })
likeSchema.index({ likedBy: 1, tweet: 1 }, { unique: true, partialFilterExpression: { tweet: { $exists: true } } })

export const Like = mongoose.model("Like", likeSchema)
