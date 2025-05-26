import * as tracing from "./tracing"
import * as bus from "./bus"
import * as authorize from "./authorize"
import * as storage from "./storage"
import * as env from "./env"

// Export specific functions with their types
export const AWSXRay = tracing.AWSXRay;
export const sendToBus = bus.sendToBus;
export const isAuthorized = authorize.isAuthorized;
export const get = storage.get;
export const put = storage.put;

// Export environment utility functions
export const isServerlessMode = env.isServerlessMode;
export const getDaprHttpPort = env.getDaprHttpPort;
export const getDaprStateStoreName = env.getDaprStateStoreName;
export const getDaprPubSubName = env.getDaprPubSubName;
export const getDaprHost = env.getDaprHost;

// Re-export types
export type { OpenAIComponentEvent, BrainContext } from './authorize';

/**
 * SQS payload interface
 */
export interface SQSPayload {
  Records?: Array<{
    body: string;
    [key: string]: any;
  }>;
  [key: string]: any;
}

/**
 * Lambda context interface
 */
export interface LambdaContext {
  callbackWaitsForEmptyEventLoop: boolean;
  [key: string]: any;
}

/**
 * Wraps a function to handle DAPR/SQS event processing
 * @param fn - The function to wrap
 * @param componentLabel - Optional label for the component (default: "component")
 * @returns A function that processes SQS or DAPR events
 */
export function daprize(fn: Function) {
  return async function (sqsPayload: SQSPayload, context: LambdaContext) {
    context.callbackWaitsForEmptyEventLoop = true;
    
    if (sqsPayload.Records) {
      for (const record of sqsPayload.Records) {
        let recordEvent = JSON.parse(record.body)
        let fullPayload
        if (recordEvent.event && recordEvent.event.body) { // Is HTTP or SQS body payload
          fullPayload = JSON.parse(recordEvent.event.body)
        } else { // Is Dapr pubsub payload
          fullPayload = recordEvent
        }
        
        console.log("daprize fullPayload", JSON.stringify(fullPayload, null, 2))
        if (fullPayload.event) {
          await fn(fullPayload.event, fullPayload.context)
        }
      }
    }
  }
}

