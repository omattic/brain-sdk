"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendToBus = sendToBus;
const AWS = __importStar(require("@aws-sdk/client-sqs"));
const tracing_1 = require("./tracing");
const dapr_1 = require("@dapr/dapr");
const env_1 = require("./env");
// Initialize SQS client for serverless mode
const sqsClient = tracing_1.AWSXRay.captureAWSv3Client(new AWS.SQS({ region: process.env.REGION || "us-east-1" }));
// Initialize Dapr client for Dapr mode
let daprClient = null;
// Lazy initialization of Dapr client to avoid issues during testing or when not needed
function getDaprClient() {
    if (!daprClient) {
        daprClient = new dapr_1.DaprClient({
            daprHost: (0, env_1.getDaprHost)(),
            daprPort: (0, env_1.getDaprHttpPort)(),
            communicationProtocol: dapr_1.CommunicationProtocolEnum.HTTP,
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
function sendToBus(queueName, event) {
    // Use SQS if in serverless mode
    if ((0, env_1.isServerlessMode)()) {
        return sendToSQS(queueName, event);
    }
    // Otherwise use Dapr pub/sub
    return sendToDapr(queueName, event);
}
/**
 * Sends a message to an AWS SQS queue (for serverless mode)
 */
function sendToSQS(queueName, event) {
    console.log("📮 Sending to SQS", queueName, JSON.stringify(event, null, 2));
    let params = {
        UseQueueUrlAsEndpoint: true,
        MessageBody: typeof (event) === "string" ? event : JSON.stringify(event),
        QueueUrl: `https://sqs.${process.env.REGION || "us-east-1"}.amazonaws.com/${process.env.AWS_ACCOUNT}/${process.env.SQS_PREFIX}${queueName}`,
    };
    console.log("SQS params", params);
    return sqsClient.sendMessage(params);
}
/**
 * Publishes a message to a Dapr pub/sub topic
 */
async function sendToDapr(topicName, event) {
    const pubsubName = (0, env_1.getDaprPubSubName)();
    const client = getDaprClient();
    console.log(`📮 Publishing to Dapr pub/sub '${pubsubName}', topic: ${topicName}`, JSON.stringify(event, null, 2));
    try {
        // Publish to Dapr pub/sub
        await client.pubsub.publish(pubsubName, topicName, event);
        return { success: true, messageId: `dapr-${Date.now()}` };
    }
    catch (error) {
        console.error("Error publishing to Dapr pub/sub:", error);
        throw error;
    }
}
