import * as tracing from "./tracing"
import * as bus from "./bus"
import * as authorize from "./authorize"
import * as storage from "./storage"

// tracing.AWSXRay.captureHTTPsGlobal(require('http'));
// tracing.AWSXRay.captureHTTPsGlobal(require('https'));

export const sendToBus = bus.sendToBus
export const AWSXRay = tracing.AWSXRay
export const isAuthorized = authorize.isAuthorized
export const get = storage.get
export const put = storage.put

export function daprize(fn: Function, componentLabel: string = "component") {
  return async function (sqsPayload, context) {
    context.callbackWaitsForEmptyEventLoop = true;
    // const segment = new AWSXRay.Segment('multi-no-async');
    // AWSXRay.utils.LambdaUtils.populateTraceData(segment, process.env._X_AMZN_TRACE_ID);

    if (sqsPayload.Records) {
      for (const record of sqsPayload.Records) {

        console.log("daprize record 🚀", JSON.stringify(record, null, 2));
        let recordEvent = JSON.parse(record.body)
        console.log("🟢 ", typeof recordEvent, recordEvent)

        let fullPayload
        if (recordEvent.event && recordEvent.event.body) { // Is HTTP or SQS body payload
          console.log("🟢 HAS BODY")
          fullPayload = JSON.parse(recordEvent.event.body)
        } else { // Is Dapr pubsub payload
          fullPayload = recordEvent
        }
        // let seg = AWSXRay.getSegment()
        // console.log("process.env._X_AMZN_TRACE_ID", process.env._X_AMZN_TRACE_ID)
        // // var segment = new AWSXRay.Segment("[" + componentLabel +"]");
        // // AWSXRay.setSegment(segment)
        // let subseg = new AWSXRay.Subsegment("[" + componentLabel + "]")
        // console.log("subseg.id", subseg.id)
        // seg.addSubsegment(subseg)
        console.log("daprize fullPayload", JSON.stringify(fullPayload, null, 2))
        if (fullPayload.event) {
          await fn(fullPayload.event, fullPayload.context)
        }
        // subseg.close()
      }
    }
  }
}

