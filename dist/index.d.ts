import * as tracing from "./tracing";
import * as bus from "./bus";
import * as authorize from "./authorize";
import * as storage from "./storage";
export declare const AWSXRay: typeof tracing.AWSXRay;
export declare const sendToBus: typeof bus.sendToBus;
export declare const isAuthorized: typeof authorize.isAuthorized;
export declare const get: typeof storage.get;
export declare const put: typeof storage.put;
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
export declare function daprize(fn: Function, componentLabel?: string): (sqsPayload: SQSPayload, context: LambdaContext) => Promise<void>;
