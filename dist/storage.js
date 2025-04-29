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
const s3client = tracing_1.AWSXRay.captureAWSv3Client(new client_s3_1.S3Client({
    region: process.env.REGION || "us-east-1",
}));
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
    let putParams = {
        Bucket: process.env.BUCKET_NAME,
        Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
        Body: checkValueIsString(value),
    };
    console.log("PUT", putParams);
    return uploadToS3(putParams);
}
async function get(key, opts) {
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
            console.log(`GET (maxRetries: ${maxRetries})`, getParams, retryCount > 0 ? `(retry ${retryCount}/${maxRetries})` : "");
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
