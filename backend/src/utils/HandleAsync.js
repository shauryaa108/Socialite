const HandleAsync = (requestHandler)=>{
    return(req, res, next)=>{
        Promise.resolve(
            requestHandler(req, res, next)
        ).catch( (error)=>{
                next(error)
            })
    }
}

export {HandleAsync}
