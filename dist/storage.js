"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.put = put;
exports.get = get;
const client_s3_1 = require("@aws-sdk/client-s3");
const tracing_1 = require("./tracing");
const mime_types_1 = __importDefault(require("mime-types"));
const dapr_1 = require("@dapr/dapr");
const env_1 = require("./env");
// Initialize S3 client for serverless mode
const s3client = tracing_1.AWSXRay.captureAWSv3Client(new client_s3_1.S3Client({
    region: process.env.REGION || "us-east-1",
}));
// Initialize Dapr client for Dapr mode
let daprClient = null;
// Lazy initialization of Dapr client to avoid issues during testing or when not needed
function getDaprClient() {
    if (!daprClient) {
        daprClient = new dapr_1.DaprClient({
            daprHost: (0, env_1.getDaprHost)(),
            daprPort: (0, env_1.getDaprHttpPort)(),
            communicationProtocol: dapr_1.CommunicationProtocolEnum.HTTP,
        });
    }
    return daprClient;
}
function endWithJson(path) {
    if (path.endsWith(".html")) {
        return path;
    }
    if (!path.endsWith(".json")) {
        return path + ".json";
    }
    return path;
}
function checkKey(key) {
    if (key.includes(".."))
        throw new Error("Key cannot contain '..'");
    if (key.endsWith("/"))
        throw new Error("Key cannot end with /");
    if (key.endsWith("\\"))
        throw new Error("Key cannot end with \\");
    if (key.startsWith("/"))
        throw new Error("Key cannot start with /");
    if (key.endsWith(".csv"))
        return key;
    return endWithJson(`${key}`);
}
function checkValueIsObject(value) {
    try {
        if (typeof value === "string") {
            value = JSON.parse(value);
        }
        // return value;
    }
    catch (_err) {
        console.log("Error parsing value", value, _err);
        // return value;
    }
    return value;
}
function checkValueIsString(value) {
    try {
        if (typeof value !== "string") {
            value = JSON.stringify(value, null, 2);
        }
        else if (value.length === 0) {
            value = "{}";
        }
        return value;
    }
    catch (err) {
        console.log("err");
        return "" + value;
    }
}
function mimeType(path) {
    return mime_types_1.default.lookup(path) || 'application/octet-stream';
}
function uploadToS3(options) {
    options.ContentType = mimeType(options.Key || "");
    return s3client.send(new client_s3_1.PutObjectCommand(options));
}
async function put(key, value) {
    // Use S3 if in serverless mode
    if ((0, env_1.isServerlessMode)()) {
        return putToS3(key, value);
    }
    // Otherwise use Dapr state store
    return putToDapr(key, value);
}
/**
 * Stores data in S3 (for serverless mode)
 */
async function putToS3(key, value) {
    let putParams = {
        Bucket: process.env.BUCKET_NAME,
        Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
        Body: checkValueIsString(value),
    };
    console.log("PUT to S3", putParams);
    try {
        const response = await uploadToS3(putParams);
        return { success: true, ...response };
    }
    catch (error) {
        console.error("Error uploading to S3:", error);
        throw error;
    }
}
/**
 * Stores data in Dapr state store
 */
async function putToDapr(key, value) {
    const stateStoreName = (0, env_1.getDaprStateStoreName)();
    const client = getDaprClient();
    const formattedKey = `${checkKey(`${key}`)}`.toLowerCase();
    console.log(`PUT to Dapr state store '${stateStoreName}', key: ${formattedKey}`);
    try {
        // Save to Dapr state store
        await client.state.save(stateStoreName, [
            {
                key: formattedKey,
                value: value
            }
        ]);
        return { success: true, key: formattedKey };
    }
    catch (error) {
        console.error("Error saving to Dapr state store:", error);
        throw error;
    }
}
async function get(key, opts) {
    // Use S3 if in serverless mode
    if ((0, env_1.isServerlessMode)()) {
        return getFromS3(key, opts);
    }
    // Otherwise use Dapr state store
    return getFromDapr(key, opts);
}
/**
 * Retrieves data from S3 (for serverless mode)
 */
async function getFromS3(key, opts) {
    let getParams = {
        Bucket: process.env.BUCKET_NAME,
        Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
    };
    let retryCount = 0;
    let maxRetries = 0;
    if (opts?.retry && opts.retry > 0 && typeof opts.retry === "number") {
        maxRetries = opts?.retry;
    }
    while (true) {
        try {
            console.log(`GET from S3 (maxRetries: ${maxRetries})`, getParams, retryCount > 0 ? `(retry ${retryCount}/${maxRetries})` : "");
            const result = await s3client.send(new client_s3_1.GetObjectCommand(getParams));
            const body = await result.Body?.transformToString();
            return checkValueIsObject(body || "");
        }
        catch (err) {
            console.log(err);
            const isNotFoundError = err.name === "NoSuchKey" || err.$metadata?.httpStatusCode === 404;
            if (isNotFoundError && retryCount < maxRetries) {
                retryCount++;
                console.log(`Object not found, retrying (${retryCount}/${maxRetries})`, getParams);
                // Add exponential backoff delay between retries
                await new Promise(resolve => setTimeout(resolve, 100 * Math.pow(2, retryCount)));
                continue;
            }
            console.log("Did not find:", getParams);
            return null;
        }
    }
}
/**
 * Retrieves data from Dapr state store
 */
async function getFromDapr(key, opts) {
    const stateStoreName = (0, env_1.getDaprStateStoreName)();
    const client = getDaprClient();
    const formattedKey = `${checkKey(`${key}`)}`.toLowerCase();
    let retryCount = 0;
    let maxRetries = 0;
    if (opts?.retry && opts.retry > 0 && typeof opts.retry === "number") {
        maxRetries = opts?.retry;
    }
    while (true) {
        try {
            console.log(`GET from Dapr state store '${stateStoreName}', key: ${formattedKey}`, retryCount > 0 ? `(retry ${retryCount}/${maxRetries})` : "");
            // Get from Dapr state store
            const result = await client.state.get(stateStoreName, formattedKey);
            if (result === null) {
                if (retryCount < maxRetries) {
                    retryCount++;
                    console.log(`Object not found in Dapr, retrying (${retryCount}/${maxRetries})`, formattedKey);
                    // Add exponential backoff delay between retries
                    await new Promise(resolve => setTimeout(resolve, 100 * Math.pow(2, retryCount)));
                    continue;
                }
                console.log("Did not find in Dapr state store:", formattedKey);
                return null;
            }
            return result;
        }
        catch (err) {
            console.error("Error retrieving from Dapr state store:", err);
            if (retryCount < maxRetries) {
                retryCount++;
                console.log(`Error in Dapr get, retrying (${retryCount}/${maxRetries})`, formattedKey);
                // Add exponential backoff delay between retries
                await new Promise(resolve => setTimeout(resolve, 100 * Math.pow(2, retryCount)));
                continue;
            }
            console.log("Failed to retrieve from Dapr state store:", formattedKey);
            return null;
        }
    }
}
