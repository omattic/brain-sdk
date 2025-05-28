import * as AWS from "@aws-sdk/client-sqs";
import { isServerlessMode } from './env';
import { sendToSQS } from './bus/aws';
import { sendToDapr, DaprPublishResponse } from './bus/dapr';

// Re-export for backward compatibility
export type { DaprPublishResponse };

/**
 * Sends a message to a queue/topic
 * Uses Dapr pub/sub by default, or SQS if in serverless mode
 * 
 * @param queueName - The name of the queue/topic to send to
 * @param event - The event data to send
 * @returns Promise with the send result
 */
export function sendToBus(
  queueName: string,
  event: any
): Promise<AWS.SendMessageCommandOutput | DaprPublishResponse> {
  // Use SQS if in serverless mode
  if (isServerlessMode()) {
    return sendToSQS(queueName, event);
  }
  
  // Otherwise use Dapr pub/sub
  return sendToDapr(queueName, event);
}
