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

export const Like = mongoose.model("Like", likeSchema)