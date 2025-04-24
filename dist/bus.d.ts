import * as AWS from "@aws-sdk/client-sqs";
export declare function sendToBus(queueName: string, event: any): Promise<AWS.SendMessageCommandOutput>;
