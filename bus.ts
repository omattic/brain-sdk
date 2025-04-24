// const sqsClient = new AWS.SQS({ region: "us-east-1" })
import { AWSXRay } from "src/brain-sdk/tracing";
import * as AWS from "@aws-sdk/client-sqs";

const sqsClient = AWSXRay.captureAWSv3Client(new AWS.SQS({ region: process.env.REGION || "us-east-1" }))

export function sendToBus(
  queueName: string,
  event: any
): Promise<AWS.SendMessageCommandOutput> {
  console.log("📮", queueName, JSON.stringify(event, null, 2));
  let params = {
    UseQueueUrlAsEndpoint: true,
    MessageBody: typeof (event) === "string" ? event : JSON.stringify(event),
    QueueUrl: `https://sqs.${process.env.REGION || "us-east-1"}.amazonaws.com/${process.env.AWS_ACCOUNT}/${process.env.SQS_PREFIX}${queueName}`,
  };

  console.log("send params", params);
  return sqsClient.sendMessage(params as AWS.SendMessageCommandInput);
}
