import { isServerlessMode } from './env';
import { getFromS3, putToS3, S3Response } from './storage/aws';
import { getFromDapr, putToDapr, DaprStateResponse } from './storage/dapr';
import { endWithJson, checkKey, checkValueIsObject, checkValueIsString } from './utils';

// Re-export types for backward compatibility
export type { S3Response, DaprStateResponse };

// Re-export utility functions for backward compatibility
export { endWithJson, checkKey, checkValueIsObject, checkValueIsString };

// Type definition for options
export type GetOptions = {
  retry: number
}

/**
 * Retrieves data from storage
 * Uses Dapr state store by default, or S3 if in serverless mode
 * 
 * @param key - The key to retrieve
 * @param opts - Options for retrieval (e.g., retry count)
 * @returns Promise with the retrieved data
 */
export async function get(key: string, opts?: GetOptions): Promise<any> {
  // Use S3 if in serverless mode
  if (isServerlessMode()) {
    return getFromS3(key, opts);
  }
  
  // Otherwise use Dapr state store
  return getFromDapr(key, opts);
}

/**
 * Stores data in storage
 * Uses Dapr state store by default, or S3 if in serverless mode
 * 
 * @param key - The key to store under
 * @param value - The data to store
 * @returns Promise with the storage result
 */
export async function put(key: string, value: object): Promise<S3Response | DaprStateResponse> {
  // Use S3 if in serverless mode
  if (isServerlessMode()) {
    return putToS3(key, value);
  }
  
  // Otherwise use Dapr state store
  return putToDapr(key, value);
}
