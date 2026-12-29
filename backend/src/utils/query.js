import { Like } from "../models/like.model.js"

export const paging = (req, fallback = 10) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || fallback, 1), 50)
    return { limit, skip: (Math.max(parseInt(req.query.page) || 1, 1) - 1) * limit }
}

export const withLikes = async (docs, key, userId) => {
    const rows = await Like.find({ [key]: { $in: docs.map((d) => d._id) } }).select(`${key} likedBy`).lean()
    return docs.map((d) => {
        const mine = rows.filter((r) => String(r[key]) === String(d._id))
        return { ...d, likes: mine.length, liked: mine.some((r) => String(r.likedBy) === String(userId)) }
    })
}
