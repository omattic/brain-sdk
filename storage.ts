import {
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
  GetObjectCommand,
  // ListObjectsV2Command,
  // ListObjectsV2CommandInput,
  // ObjectCannedACL
  // HeadObjectCommand,
  // DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import * as AWSXRay from "aws-xray-sdk-core"
import mime from 'mime-types';

const s3client = AWSXRay.captureAWSv3Client(new S3Client({
  region: process.env.REGION || "us-east-1",
}))

function endWithJson(path: string) {
  if (path.endsWith(".html")) {
    return path;
  }
  if (!path.endsWith(".json")) {
    return path + ".json";
  }
  return path;
}

function checkKey(key: string) {
  if (key.includes("..")) throw new Error("Key cannot contain '..'");
  if (key.endsWith("/")) throw new Error("Key cannot end with /");
  if (key.endsWith("\\")) throw new Error("Key cannot end with \\");
  if (key.startsWith("/")) throw new Error("Key cannot start with /");

  if (key.endsWith(".csv")) return key

  return endWithJson(`${key}`);
}

function checkValueIsObject(value: string) {
  try {
    if (typeof value === "string") {
      value = JSON.parse(value);
    }
    // return value;
  } catch (_err) {
    console.log("Error parsing value", value, _err);
    // return value;
  }
  return value;
}


function checkValueIsString(value: any) {
  try {
    if (typeof value !== "string") {
      value = JSON.stringify(value, null, 2);
    } else if (value.length === 0) {
      value = "{}";
    }
    return value;
  } catch (err) {
    console.log("err")
    return "" + value
  }
}

function mimeType(path: string) {
  return mime.lookup(path) || 'application/octet-stream';
}

function uploadToS3(options: PutObjectCommandInput) {
  options.ContentType = mimeType(options.Key || "")
  return s3client.send(new PutObjectCommand(options));
}

export async function put(key: string, value: object) {
  let putParams = {
    Bucket: process.env.BUCKET_NAME,
    Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
    Body: checkValueIsString(value),
  };

  console.log("PUT", putParams);

  return uploadToS3(putParams);
}

export async function get(key: string): Promise<any> {
  let getParams = {
    Bucket: process.env.BUCKET_NAME,
    Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
  };
  try {
    console.log("GET", getParams)

    const result = await s3client.send(
      new GetObjectCommand(getParams)
    );

    const body = await result.Body?.transformToString();
    return checkValueIsObject(body || "");
  } catch (err) {
    // log("Error getting", params, err);
    console.log("not found:", getParams)
    return null
  }
}
