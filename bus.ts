import * as AWS from "@aws-sdk/client-sqs";
import { AWSXRay } from "./tracing";
import { DaprClient, HttpMethod, CommunicationProtocolEnum } from '@dapr/dapr';
import { isServerlessMode, getDaprHttpPort, getDaprPubSubName, getDaprHost } from './env';

// Type for Dapr pub/sub response
type DaprPublishResponse = {
  success: boolean;
  messageId?: string;
  [key: string]: any;
};

// Initialize SQS client for serverless mode
const sqsClient = AWSXRay.captureAWSv3Client(new AWS.SQS({ region: process.env.REGION || "us-east-1" }));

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

/**
 * Sends a message to an AWS SQS queue (for serverless mode)
 */
function sendToSQS(
  queueName: string,
  event: any
): Promise<AWS.SendMessageCommandOutput> {
  console.log("📮 Sending to SQS", queueName, JSON.stringify(event, null, 2));
  let params = {
    UseQueueUrlAsEndpoint: true,
    MessageBody: typeof (event) === "string" ? event : JSON.stringify(event),
    QueueUrl: `https://sqs.${process.env.REGION || "us-east-1"}.amazonaws.com/${process.env.AWS_ACCOUNT}/${process.env.SQS_PREFIX}${queueName}`,
  };

  console.log("SQS params", params);
  return sqsClient.sendMessage(params as AWS.SendMessageCommandInput);
}

/**
 * Publishes a message to a Dapr pub/sub topic
 */
async function sendToDapr(
  topicName: string,
  event: any
): Promise<DaprPublishResponse> {
  const pubsubName = getDaprPubSubName();
  const client = getDaprClient();
  
  console.log(`📮 Publishing to Dapr pub/sub '${pubsubName}', topic: ${topicName}`, JSON.stringify(event, null, 2));
  
  try {
    // Publish to Dapr pub/sub
    await client.pubsub.publish(pubsubName, topicName, event);
    return { success: true, messageId: `dapr-${Date.now()}` };
  } catch (error) {
    console.error("Error publishing to Dapr pub/sub:", error);
    throw error;
  }
}
