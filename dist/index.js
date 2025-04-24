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
exports.put = exports.get = exports.isAuthorized = exports.sendToBus = exports.AWSXRay = void 0;
exports.daprize = daprize;
const tracing = __importStar(require("./tracing"));
const bus = __importStar(require("./bus"));
const authorize = __importStar(require("./authorize"));
const storage = __importStar(require("./storage"));
// Export specific functions with their types
exports.AWSXRay = tracing.AWSXRay;
exports.sendToBus = bus.sendToBus;
exports.isAuthorized = authorize.isAuthorized;
exports.get = storage.get;
exports.put = storage.put;
/**
 * Wraps a function to handle DAPR/SQS event processing
 * @param fn - The function to wrap
 * @param componentLabel - Optional label for the component (default: "component")
 * @returns A function that processes SQS or DAPR events
 */
function daprize(fn, componentLabel = "component") {
    return async function (sqsPayload, context) {
        context.callbackWaitsForEmptyEventLoop = true;
        if (sqsPayload.Records) {
            for (const record of sqsPayload.Records) {
                console.log("daprize record 🚀", JSON.stringify(record, null, 2));
                let recordEvent = JSON.parse(record.body);
                console.log("🟢 ", typeof recordEvent, recordEvent);
                let fullPayload;
                if (recordEvent.event && recordEvent.event.body) { // Is HTTP or SQS body payload
                    console.log("🟢 HAS BODY");
                    fullPayload = JSON.parse(recordEvent.event.body);
                }
                else { // Is Dapr pubsub payload
                    fullPayload = recordEvent;
                }
                console.log("daprize fullPayload", JSON.stringify(fullPayload, null, 2));
                if (fullPayload.event) {
                    await fn(fullPayload.event, fullPayload.context);
                }
            }
        }
    };
}
