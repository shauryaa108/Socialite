import { redis } from "./redis_config.js"
import { Video } from "../models/video.model.js"

const PENDING = "views:pending"        // videoId -> new views since last flush
const PROCESSING = "views:processing"  // batch currently being written to MongoDB
const FLUSH_MS = 30_000

let timer = null
let running = null

const recordView = async (videoId) => {
    try {
        await redis.hincrby(PENDING, videoId, 1)
    } catch (error) {
        // Redis is down: write straight to MongoDB so the view isn't lost
        console.error("VIEW BUFFER ERROR:", error.message)
        await Video.updateOne({ _id: videoId, isPublished: true }, { $inc: { views: 1 } })
    }
}

const writeBatch = async () => {
    // A leftover batch means the last flush failed, so retry it before taking a new one
    if (!(await redis.exists(PROCESSING))) {
        if (!(await redis.exists(PENDING))) return
        await redis.rename(PENDING, PROCESSING)
    }

    const counts = await redis.hgetall(PROCESSING)
    const ops = Object.entries(counts).map(([videoId, count]) => ({
        updateOne: {
            filter: { _id: videoId, isPublished: true },
            update: { $inc: { views: Number(count) } },
            timestamps: false // a view shouldn't change updatedAt
        }
    }))

    if (ops.length) await Video.bulkWrite(ops, { ordered: false })
    await redis.del(PROCESSING) // only after MongoDB has accepted the batch
    console.log(`VIEWS FLUSHED: ${ops.length} videos`)
}

// Never run two flushes at once in the same process
const flushViews = () => {
    running ??= writeBatch()
        .catch((error) => console.error("VIEW FLUSH ERROR:", error.message))
        .finally(() => { running = null })
    return running
}

const startViewFlusher = () => {
    timer ??= setInterval(flushViews, FLUSH_MS)
}

const stopViewFlusher = async () => {
    clearInterval(timer)
    timer = null
    await running
    await flushViews()
}

export { recordView, flushViews, startViewFlusher, stopViewFlusher }