import mongoose , {Schema} from "mongoose";
import { User } from "./user.model.js";

const tweetSchema = new mongoose.Schema({
    owner : {
        type : mongoose.Types.ObjectId,
        ref : "User",
        required : true
    },
    content : { maxlength: 500,
        type : String,
        required : true
    }
}, {timestamps : true})

export const Tweet = mongoose.model("Tweet", tweetSchema)
