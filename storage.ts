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
import { AWSXRay } from "./tracing";
import mime from 'mime-types';
import { DaprClient, HttpMethod, CommunicationProtocolEnum, StateResponse } from '@dapr/dapr';
import { isServerlessMode, getDaprHttpPort, getDaprStateStoreName, getDaprHost } from './env';

// Type for S3 response
type S3Response = {
  success: boolean;
  ETag?: string;
  [key: string]: any;
};

// Type for Dapr state store response
type DaprStateResponse = {
  success: boolean;
  key?: string;
  [key: string]: any;
};

// Initialize S3 client for serverless mode
const s3client = AWSXRay.captureAWSv3Client(new S3Client({
  region: process.env.REGION || "us-east-1",
}));

// Initialize Dapr client for Dapr mode
let daprClient: DaprClient | null = null;

// Lazy initialization of Dapr client to avoid issues during testing or when not needed
function getDaprClient(): DaprClient {
  if (!daprClient) {
    daprClient = new DaprClient({
      daprHost: getDaprHost(),
      daprPort: getDaprHttpPort(),
      communicationProtocol: CommunicationProtocolEnum.HTTP,
    });
  }
  return daprClient;
}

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

export async function put(key: string, value: object): Promise<S3Response | DaprStateResponse> {
  // Use S3 if in serverless mode
  if (isServerlessMode()) {
    return putToS3(key, value);
  }
  
  // Otherwise use Dapr state store
  return putToDapr(key, value);
}

/**
 * Stores data in S3 (for serverless mode)
 */
async function putToS3(key: string, value: object): Promise<S3Response> {
  let putParams = {
    Bucket: process.env.BUCKET_NAME,
    Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
    Body: checkValueIsString(value),
  };

  console.log("PUT to S3", putParams);

  try {
    const response = await uploadToS3(putParams);
    return { success: true, ...response };
  } catch (error) {
    console.error("Error uploading to S3:", error);
    throw error;
  }
}

/**
 * Stores data in Dapr state store
 */
async function putToDapr(key: string, value: object): Promise<DaprStateResponse> {
  const stateStoreName = getDaprStateStoreName();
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
  } catch (error) {
    console.error("Error saving to Dapr state store:", error);
    throw error;
  }
}

type GetOptions = {
  retry: number
}

export async function get(key: string, opts?: GetOptions): Promise<any> {
  // Use S3 if in serverless mode
  if (isServerlessMode()) {
    return getFromS3(key, opts);
  }
  
  // Otherwise use Dapr state store
  return getFromDapr(key, opts);
}

/**
 * Retrieves data from S3 (for serverless mode)
 */
async function getFromS3(key: string, opts?: GetOptions): Promise<any> {
  let getParams = {
    Bucket: process.env.BUCKET_NAME,
    Key: `${process.env.BRANCH}/` + `${checkKey(`${key}`)}`.toLowerCase(),
  };

  let retryCount = 0;
  let maxRetries = 0;
  if (opts?.retry && opts.retry > 0 && typeof opts.retry === "number") {
    maxRetries = opts?.retry
  }

  while (true) {
    try {
      console.log(`GET from S3 (maxRetries: ${maxRetries})`, getParams, retryCount > 0 ? `(retry ${retryCount}/${maxRetries})` : "");

      const result = await s3client.send(
        new GetObjectCommand(getParams)
      );

      const body = await result.Body?.transformToString();
      return checkValueIsObject(body || "");
    } catch (err: any) {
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
async function getFromDapr(key: string, opts?: GetOptions): Promise<any> {
  const stateStoreName = getDaprStateStoreName();
  const client = getDaprClient();
  const formattedKey = `${checkKey(`${key}`)}`.toLowerCase();
  
  let retryCount = 0;
  let maxRetries = 0;
  if (opts?.retry && opts.retry > 0 && typeof opts.retry === "number") {
    maxRetries = opts?.retry
  }

  while (true) {
    try {
      console.log(`GET from Dapr state store '${stateStoreName}', key: ${formattedKey}`, 
                  retryCount > 0 ? `(retry ${retryCount}/${maxRetries})` : "");
      
      // Get from Dapr state store
      const result = await client.state.get(stateStoreName, formattedKey);
      
      if (result.data === undefined || result.data === null) {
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
      
      return result.data;
    } catch (err: any) {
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
