import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { app } from "../src/app.js"
import { ApiResponse } from "../src/utils/ApiResponse.js"
import { paging } from "../src/utils/query.js"

let server, base

before(async () => {
    server = app.listen(0)
    await new Promise((resolve) => server.once("listening", resolve))
    base = `http://localhost:${server.address().port}/api/v1`
})

after(() => server.close())

test("success flag follows the status code", () => {
    assert.equal(new ApiResponse(201, {}).success, true)
    assert.equal(new ApiResponse(404, {}).success, false)
})

test("paging clamps bad values", () => {
    assert.deepEqual(paging({ query: { page: "-2", limit: "999" } }), { limit: 50, skip: 0 })
    assert.deepEqual(paging({ query: { page: "3" } }), { limit: 10, skip: 20 })
})

test("protected routes reject anonymous requests", async () => {
    const res = await fetch(`${base}/likes/`)
    assert.equal(res.status, 400)
    assert.equal((await res.json()).success, false)
})

test("video list rejects a bad user id", async () => {
    const res = await fetch(`${base}/videos/?userId=nope`)
    assert.equal(res.status, 400)
})

test("register validates input", async () => {
    const res = await fetch(`${base}/user/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: "A", username: "abc", email: "bad", password: "secret1" })
    })
    assert.equal(res.status, 400)
    assert.equal((await res.json()).message, "Enter a valid email")
})
