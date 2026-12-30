import mongoose, {isValidObjectId} from "mongoose"
import {User} from "../models/user.model.js"
import { Subscription } from "../models/subscription.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import { HandleAsync } from "../utils/HandleAsync.js"
import { invalidateStats } from "../utils/redis.js"

const toggleSubscription = HandleAsync(async (req, res) => {
    const {channelId} = req.params
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel ID");
    }
    const subscribe = await Subscription.aggregate([
        {
            $match:{
                subscriber: new mongoose.Types.ObjectId(req.user?._id),
                channel : new mongoose.Types.ObjectId(channelId)
            }
        }
    ])
    if(subscribe.length === 0){
        const newSubscriber = await Subscription.create({
            subscriber : req.user?._id,
            channel : channelId
        })
        return res.status(201).json(
            new ApiResponse(201, newSubscriber, "Subscribed")
        )
    }
    const deletedSubscriber = await Subscription.findByIdAndDelete(subscribe[0]._id)
    await invalidateStats();
    return res.status(200).json(
        new ApiResponse(200, {}, "Unsuscribed")
    )

    
})

const getUserChannelSubscribers = HandleAsync(async (req, res) => {
    const {channelId} = req.params
    if(!mongoose.isValidObjectId(channelId)){
        throw new ApiError(400, "Invalid channel Id")
    }
    const subscribers = await Subscription.aggregate([
        {
            $match:{
                channel : new mongoose.Types.ObjectId(channelId)
            }
        },{
            $lookup:{
                from: "users",
                localField: "subscriber",
                foreignField: "_id",
                as : "subscriberDetails"
            }
        },{
            $unwind: "$subscriberDetails"
        },{
            $project:{
                _id : 1,
                username: "$subscriberDetails.username",
                user_id: "$subscriberDetails._id",
                fullName: "$subscriberDetails.fullName",
                avatar: "$subscriberDetails.avatar",
                coverImage: "$subscriberDetails.coverImage"
            }
        }
    ])
    return res.status(200).json(
        new ApiResponse(200, subscribers, "Subscribers fetched successfully")
    )

})

const getSubscribedChannels = HandleAsync(async (req, res) => {
    const subscriberId = req.user?._id
    if(!mongoose.isValidObjectId(subscriberId)){
        throw new ApiError(400, "Invalid User Id")
    }
    const channels = await Subscription.aggregate([
        {
            $match:{
                subscriber : new mongoose.Types.ObjectId(subscriberId)
            }
        },{
            $lookup:{
                from: "users",
                localField: "channel",
                foreignField: "_id",
                as : "channelDetails"
            }
        },{
            $unwind: "$channelDetails"
        },{
            $project:{
                _id : 1,
                username: "$channelDetails.username",
                user_id: "$channelDetails._id",
                fullName: "$channelDetails.fullName",
                avatar: "$channelDetails.avatar",
                coverImage: "$channelDetails.coverImage"
            }
        }
    ])
    return res.status(200).json(
        new ApiResponse(200, channels, "Channels fetched successfully")
    )
})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}
