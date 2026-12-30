import mongoose from "mongoose"
import {Video} from "../models/video.model.js"
import {Subscription} from "../models/subscription.model.js"
import {Like} from "../models/like.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {HandleAsync} from "../utils/HandleAsync.js"
import { redis } from "../utils/redis_config.js"
import { getkeyandset, invalidateVideoLists } from "../utils/redis.js"
const getChannelStats = HandleAsync(async (req, res) => {
    const userId = req.user?._id
    const { channelId } = req.params
    if (String(req.user._id) !== channelId) {
        throw new ApiError(403, "You can only view your own dashboard")
    }
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel ID");
    }
    const statsKey = (channelId) => `channel:stats:${channelId}`
    const stats = await getkeyandset(statsKey(channelId), async () => {
        const [subscriberCount, totalVideos, totals] = await Promise.all([
            Subscription.countDocuments({ channel: channelId }),
            Video.countDocuments({ owner: channelId }),
            Video.aggregate([
                { $match: { owner: new mongoose.Types.ObjectId(channelId) } },
                { $lookup: { from: "likes", localField: "_id", foreignField: "video", as: "likes" } },
                { $group: { _id: null, views: { $sum: "$views" }, likes: { $sum: { $size: "$likes" } } } }
            ])
        ])
        return {
            subscriberCount,
            totalVideos,
            totalViews: totals[0]?.views || 0,
            totalLikes: totals[0]?.likes || 0
        }
    }, 300)

    return res.status(200).json(new ApiResponse(200, stats, "Channel Analytics fetched successfully"))
})

const getChannelVideos = HandleAsync(async (req, res) => {
    const { channelId } = req.params
    if (String(req.user._id) !== channelId) {
        throw new ApiError(403, "You can only view your own dashboard")
    }
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel ID");
    }
    const videosKey = (channelId) => `channel:videos:${channelId}`
    const videos = await getkeyandset(videosKey(channelId), async () => {
        return await Video.aggregate([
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
    }, 300)
    return res.status(200).json(
        new ApiResponse(200, videos, "All videos fetched")
    )
})

export {
    getChannelStats, 
    getChannelVideos
    }
