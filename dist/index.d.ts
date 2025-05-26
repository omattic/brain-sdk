import * as tracing from "./tracing";
import * as bus from "./bus";
import * as authorize from "./authorize";
import * as storage from "./storage";
export declare const AWSXRay: typeof tracing.AWSXRay;
export declare const sendToBus: typeof bus.sendToBus;
export declare const isAuthorized: typeof authorize.isAuthorized;
export declare const get: typeof storage.get;
export declare const put: typeof storage.put;
export declare const isServerlessMode: () => boolean;
export declare const getDaprHttpPort: () => string;
export declare const getDaprStateStoreName: () => string;
export declare const getDaprPubSubName: () => string;
export declare const getDaprHost: () => string;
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
 * Dapr topic subscription configuration
 */
export interface DaprSubscription {
    pubsubName: string;
    topic: string;
    route?: string;
    metadata?: Record<string, string>;
}
/**
 * Creates an Express middleware to handle Dapr subscription requests or
 * a Lambda handler for SQS event processing in serverless mode
 * @param fnOrSubscriptions - Either a handler function (for serverless mode) or an array of Dapr subscriptions
 * @param subscriptions - An array of Dapr topic subscriptions (only used when first param is a function)
 * @returns Either an Express middleware or a Lambda handler depending on the arguments
 */
export declare function daprize(fnOrSubscriptions: Function | DaprSubscription[], subscriptions?: DaprSubscription[]): any;
