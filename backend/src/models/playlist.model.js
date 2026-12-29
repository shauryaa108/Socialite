import mongoose, {Schema} from "mongoose";
import { Video } from "./video.model.js";
import { User } from "./user.model.js";

const playlistSchema = new mongoose.Schema({
    name : { maxlength: 80,
        type : String,
        required : true
    },
    description : { maxlength: 500,
        type : String
    },
    videos : [
        {
            type : mongoose.Types.ObjectId,
            ref : "Video"
        }
    ],
    owner : {
        type : mongoose.Types.ObjectId,
        ref : "User"
    }
}, {timestamps : true})

export const Playlist = mongoose.model("Playlist", playlistSchema)
