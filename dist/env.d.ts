/**
 * Environment configuration utilities
 */
/**
 * Checks if the application is running in serverless mode
 * When true, AWS services (SQS, S3) will be used directly
 * When false, Dapr will be used for messaging and state management
 */
export declare const isServerlessMode: () => boolean;
/**
 * Gets the Dapr HTTP port for API communication
 * Defaults to 3500 if not specified
 */
export declare const getDaprHttpPort: () => string;
/**
 * Gets the name of the Dapr state store component
 * Defaults to 'statestore' if not specified
 */
export declare const getDaprStateStoreName: () => string;
/**
 * Gets the name of the Dapr pub/sub component
 * Defaults to 'pubsub' if not specified
 */
export declare const getDaprPubSubName: () => string;
/**
 * Gets the Dapr host for API communication
 * Defaults to '127.0.0.1' if not specified
 */
export declare const getDaprHost: () => string;
