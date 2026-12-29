export const limit = (max, minutes) => {
    const hits = new Map()
    setInterval(() => hits.clear(), minutes * 60000).unref()
    return (req, res, next) => {
        const n = (hits.get(req.ip) || 0) + 1
        hits.set(req.ip, n)
        if (n > max) return res.status(429).json({ success: false, message: "Too many attempts, try again later" })
        next()
    }
}
