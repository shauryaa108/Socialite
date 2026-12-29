import {redis} from "./redis_config.js"

const getkeyandset = async(key, fetchFunction, ttl = 300)=>{
    let cachedData;
    try {
        cachedData = await redis.get(key);
        if(cachedData){
            try {
                console.log("CACHE HIT : ", key);
                return JSON.parse(cachedData)
            } catch (error) {
                console.error("Invalid cached JSON:", error.message);
                await redis.del(key);
            }
        }
    } catch (error) {
        console.error("REDIS GET ERROR:", error.message);
    }
    console.log("Cache miss : ", key);
    const freshData = await fetchFunction();

    try {
        await redis.set(
            key,
            JSON.stringify(freshData),
            "EX",
            ttl
        )
        console.log("CACHE STORED:", key);
    } catch (error) {
        console.log("Redis set failed : ", key)
    }
    return freshData;
}

const invalidateVideoLists = async () => {
    try {
        await redis.incr("videos:list:version");
        console.log("VIDEO LIST CACHE INVALIDATED");
    } catch (error) {
        console.error("CACHE INVALIDATION ERROR:", error.message);
    }
};

export { getkeyandset, invalidateVideoLists }