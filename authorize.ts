import { sendToBus } from "@brain-sdk";
import { OpenAIComponentEvent } from "@components/brain";
import { renderAuthorizationBlocks } from "@components/slack/renderAuthorizationBlocks";
import { get, put } from "@services/storage";
import { BrainContext } from "@types";

export async function isAuthorized(payload: { event: OpenAIComponentEvent, context: BrainContext }, componentName, question: string) {
  if (payload.event.type === "tool_call_authorization") {
    if (payload.event.action === "authorize") {
      let persistedPayload = await get("authorization/" + payload.event.toolCallId)
      console.log("persistedPayload", JSON.stringify(persistedPayload, null, 2))
      payload.event = persistedPayload.event
      payload.context = persistedPayload.context

      return persistedPayload
    } else if (payload.event.action === "cancel") {
      return {
        error: "User cancelled the authorization",
      }
    }
  } else {
    await put(`authorization/${payload.event.toolCallId}`, payload)
    let blocks = renderAuthorizationBlocks(question, componentName, payload.event.toolCallId)
    await sendToBus("slack", {
      event: {
        fnName: "postMessage",
        params: {
          text: question,
          blocks: blocks,
        },
      },
      context: payload.context,
    })
    return false
  }
}