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
Send messages to SQS queues.

```typescript
import { sendToBus } from 'brain-sdk';

// Send a message to a queue
await sendToBus('queue-name', { 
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
S3-based storage utilities.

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

This SDK requires the following environment variables:

- `REGION`: AWS region (default: "us-east-1")
- `AWS_ACCOUNT`: AWS account ID
- `SQS_PREFIX`: Prefix for SQS queues
- `BUCKET_NAME`: S3 bucket name for storage
- `BRANCH`: Branch/environment name for storage path prefixing