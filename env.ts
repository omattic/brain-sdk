/**
 * Environment configuration utilities
 */

/**
 * Checks if the application is running in serverless mode
 * When true, AWS services (SQS, S3) will be used directly
 * When false, Dapr will be used for messaging and state management
 */
export const isServerlessMode = (): boolean => {
  return process.env.IS_SERVERLESS === 'true' || 
         process.env.IS_SERVERLESS === '1' || 
         process.env.IS_SERVERLESS === 'yes';
};

/**
 * Gets the Dapr HTTP port for API communication
 * Defaults to 3500 if not specified
 */
export const getDaprHttpPort = (): string => {
  return "" + parseInt(process.env.DAPR_HTTP_PORT || '3500', 10);
};

/**
 * Gets the name of the Dapr state store component
 * Defaults to 'statestore' if not specified
 */
export const getDaprStateStoreName = (): string => {
  return process.env.DAPR_STATE_STORE || 'statestore';
};

/**
 * Gets the name of the Dapr pub/sub component
 * Defaults to 'pubsub' if not specified
 */
export const getDaprPubSubName = (): string => {
  return process.env.DAPR_PUBSUB_NAME || 'pubsub';
};

/**
 * Gets the Dapr host for API communication
 * Defaults to '127.0.0.1' if not specified
 */
export const getDaprHost = (): string => {
  return process.env.DAPR_HOST || '127.0.0.1';
};
