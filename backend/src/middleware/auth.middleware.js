import { HandleAsync } from "../utils/HandleAsync.js";
import { User } from "../models/user.model.js";
import jwt from "jsonwebtoken"
import { ApiError } from "../utils/ApiError.js";

export const verifyJWT = HandleAsync( async (req, res, next)=>{
    try {
        const authHeader = req.headers.authorization;

        let token;

        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.split(" ")[1];
        } else if (req.cookies?.accesstoken) {
            token = req.cookies.accesstoken;
        }
        if(!token){
            throw new ApiError(400, "Unauthorised request")
        }
    
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id).select("-password -refreshtoken")
        if(!user){
            throw new ApiError(400, "Invalid authorisation token")
        }
        req.user = user;
        next()
    } catch (error) {
        throw new ApiError(400, error?.message || "Invalid token reference")
    }
})
export const optionalJWT = HandleAsync(async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1] || req.cookies?.accesstoken
        if (token) req.user = await User.findById(jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)._id).select("-password -refreshtoken")
    } catch { /* anonymous */ }
    next()
})
