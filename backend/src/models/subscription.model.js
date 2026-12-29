import mongoose , {Schema} from "mongoose";
import {User} from "./user.model.js";

const subscriptionSchema = new Schema({
    subscriber : {
        type : mongoose.Types.ObjectId , 
        ref : "User"
    },
    channel : {
        type : mongoose.Types.ObjectId,
        ref : "User"
    }
}, {timestamps : true})

subscriptionSchema.index({ subscriber: 1, channel: 1 }, { unique: true })

export const Subscription = mongoose.model("Subscription", subscriptionSchema)
