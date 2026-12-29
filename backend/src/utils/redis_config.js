import Redis from "ioredis"


// configuration part
const redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false
})

redis.on("ready", () => console.log("redis connected"))
redis.on("error", (error) => console.error("redis:", error.message))

export {redis}