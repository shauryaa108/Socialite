import express from "express";
import fs from "fs";
import helmet from "helmet"
import cors from "cors"
import cookieParser from "cookie-parser"

const app = express()

app.use(helmet())

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({limit : "16kb"}))
app.use(cookieParser())
app.use(express.urlencoded({extended:true, limit:"16kb"}))

import {router as userReg} from "./routes/user.route.js"
import {router as commentReg} from "./routes/comment.route.js"
import videoRouter from "./routes/video.routes.js";
import likesRouter from "./routes/likes.routes.js";
import playlistRouter from "./routes/playlist.route.js";
import subscriptionRouter from "./routes/subscription.route.js";
import tweetRouter from "./routes/tweet.route.js";
import dashboardRouter from "./routes/dashboard.route.js";

app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/likes", likesRouter);
app.use("/api/v1/playlists", playlistRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/tweets", tweetRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/user", userReg)
app.use("/api/v1/comment", commentReg)

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    for (const f of [req.file, ...Object.values(req.files || {}).flat()]) if (f?.path) fs.rm(f.path, { force: true }, () => {})
    if (err.name === "MulterError") err.status = 400
    let status = err.statusCode || err.status || 500
    let message = err.message
    if (err.name === "ValidationError" || err.name === "CastError") status = 400
    if (err.code === 11000) { status = 409; message = "That value is already taken" }
    if (status >= 500) { console.error(err); message = "Something went wrong on the server" }
    res.status(status).json({ statusCode: status, success: false, message, data: null })
})

export {app}
