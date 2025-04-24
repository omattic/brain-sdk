"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.put = put;
exports.get = get;
const client_s3_1 = require("@aws-sdk/client-s3");
const AWSXRay = __importStar(require("aws-xray-sdk-core"));
const mime_types_1 = __importDefault(require("mime-types"));
const s3client = AWSXRay.captureAWSv3Client(new client_s3_1.S3Client({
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
async function get(key) {
    let getParams = {
        Bucket: process.env.BUCKET_NAME,
        Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
    };
    try {
        console.log("GET", getParams);
        const result = await s3client.send(new client_s3_1.GetObjectCommand(getParams));
        const body = await result.Body?.transformToString();
        return checkValueIsObject(body || "");
    }
    catch (err) {
        // log("Error getting", params, err);
        console.log("not found:", getParams);
        return null;
    }
}
