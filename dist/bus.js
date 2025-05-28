"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendToBus = sendToBus;
const env_1 = require("./env");
const aws_1 = require("./bus/aws");
const dapr_1 = require("./bus/dapr");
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
        return (0, aws_1.sendToSQS)(queueName, event);
    }
    // Otherwise use Dapr pub/sub
    return (0, dapr_1.sendToDapr)(queueName, event);
}
