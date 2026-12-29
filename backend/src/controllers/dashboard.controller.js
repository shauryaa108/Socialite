import mongoose from "mongoose"
import {Video} from "../models/video.model.js"
import {Subscription} from "../models/subscription.model.js"
import {Like} from "../models/like.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {HandleAsync} from "../utils/HandleAsync.js"

const getChannelStats = HandleAsync(async (req, res) => {
    const userId = req.user?._id
    const { channelId } = req.params
    if (String(req.user._id) !== channelId) {
        throw new ApiError(403, "You can only view your own dashboard")
    }
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel ID");
    }
     const subscriberCount = await Subscription.countDocuments({
        channel: channelId
    })
    const totalVideos = await Video.countDocuments({
        owner: channelId
    })
    const Likes = await Video.aggregate([
        {
            $match : {
                owner : new mongoose.Types.ObjectId(channelId)
            }
        },{
            $lookup : {
                from : "likes",
                localField : "_id",
                foreignField: "video",
                as : "VideoLikes"
            }
        },{
            $project : {
                views : 1,
                likeCount : {$size : "$VideoLikes"}
            }
        },{
            $group: {
                _id : null,
                totalViews : {$sum : "$views"},
                totalLikes : {$sum : "$likeCount"}
            }
        }
    ])
    const totalLikes = Likes[0]?.totalLikes || 0
    const totalViews = Likes[0]?.totalViews || 0
    return res.status(200).json(
        new ApiResponse(200, {
                totalLikes,
                totalVideos,
                totalViews,
                subscriberCount
            },
            "Channel Analytics fetched successfully"
        )
    )
})

const getChannelVideos = HandleAsync(async (req, res) => {
    const { channelId } = req.params
    if (String(req.user._id) !== channelId) {
        throw new ApiError(403, "You can only view your own dashboard")
    }
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel ID");
    }
    const videos = await Video.aggregate([
        {
            $match : {
                owner : new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $project: {
                videoFile: 1,
                thumbnail: 1,
                title: 1,
                duration: 1,
                views: 1
            }
        }
    ])
    return res.status(200).json(
        new ApiResponse(200, videos, "All videos fetched")
    )
})

export {
    getChannelStats, 
    getChannelVideos
    }
