import autocannon from "autocannon";

const runBenchmark = async () => {
    const result = await autocannon({
        url: "http://localhost:8000/api/v1/videos/",
        connections: 10,
        duration: 20,
        pipelining: 1
    });

    console.log("\nBENCHMARK RESULTS");
    console.log("Requests:", result.requests.total);
    console.log("Average latency:", result.latency.average, "ms");
    console.log("P50 latency:", result.latency.p50, "ms");
    console.log("P95 latency:", result.latency.p95, "ms");
    console.log("Throughput:", result.throughput, "bytes/sec");
};

runBenchmark();