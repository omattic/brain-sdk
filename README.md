# Brain SDK

A TypeScript module containing shared utilities for brain components.

## Installation

```bash
npm install brain-sdk
# or
pnpm add brain-sdk
```

## Features

### Tracing
AWS X-Ray utilities for tracing your applications.

```typescript
import { AWSXRay } from 'brain-sdk';

// Use X-Ray SDK
const client = AWSXRay.captureAWSv3Client(new AWS.S3Client());
```

### Message Bus
Send messages using either Dapr pub/sub (default) or SQS queues (serverless mode).

```typescript
import { sendToBus } from 'brain-sdk';

// Send a message to a topic/queue
await sendToBus('topic-name', { 
  event: { 
    type: 'message',
    data: 'Hello world'
  },
  context: {
    userId: '123'
  }
});
```

### Storage
State management using either Dapr state store (default) or S3 storage (serverless mode).

```typescript
import { get, put } from 'brain-sdk';

// Store data
await put('users/123', { name: 'John Doe' });

// Retrieve data
const user = await get('users/123');
```

### Authorization
Handle authorization flows.

```typescript
import { isAuthorized } from 'brain-sdk';

// Check if an action is authorized
const authResult = await isAuthorized(
  {
    event: { type: 'tool_call', toolCallId: '123' },
    context: { userId: '456', channelId: 'channel123' }
  },
  'my-component',
  'Can I access your data?'
);

if (authResult === false) {
  // Authorization pending
  return;
}

if (authResult.error) {
  // Authorization denied
  console.log(authResult.error);
  return;
}

// Authorization granted
// Continue with operation
```

### Event Processing
Process DAPR/SQS events with the daprize wrapper.

```typescript
import { daprize } from 'brain-sdk';

// Your handler function
async function handleEvent(event, context) {
  console.log('Processing event:', event);
  // Your logic here
}

// Wrap it for SQS/DAPR compatibility
export const handler = daprize(handleEvent, 'my-component');
```

## Development

```bash
# Install dependencies
pnpm install

# Build the package
pnpm build

# Run tests (when implemented)
pnpm test
```

## Environment Variables

This SDK supports two modes of operation: Dapr mode (default) and Serverless mode.

### Common Environment Variables
- `BRANCH`: Branch/environment name for storage path prefixing (used in both modes)

### Dapr Mode Environment Variables (Default)
- `DAPR_HTTP_PORT`: Dapr HTTP port for API communication (default: "3500")
- `DAPR_HOST`: Dapr host for API communication (default: "127.0.0.1")
- `DAPR_STATE_STORE`: Name of the Dapr state store component (default: "statestore")
- `DAPR_PUBSUB_NAME`: Name of the Dapr pub/sub component (default: "pubsub")

### Serverless Mode Environment Variables
To enable serverless mode (using AWS services directly), set `IS_SERVERLESS=true` and configure:
- `REGION`: AWS region (default: "us-east-1")
- `AWS_ACCOUNT`: AWS account ID
- `SQS_PREFIX`: Prefix for SQS queues
- `BUCKET_NAME`: S3 bucket name for storage