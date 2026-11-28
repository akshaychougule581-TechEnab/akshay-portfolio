const lessons = [
  {
    id: 'first-request',
    title: 'Make Your First REST API Request',
    minutes: '15–20 min',
    goal: 'Build an authenticated GET request and use the response to verify a customer record.',
    scenario: 'You’re onboarding Northwind Studio into RelayDesk, a fictional customer operations platform. Confirm that the workspace can read customer cus_101 before it goes live.',
    topics: [
      ['Read the request contract', 'An HTTP request names an action and a resource. GET reads a resource. In RelayDesk, GET /v1/customers lists customers and GET /v1/customers/cus_101 reads one customer. POST commonly submits data and can change state. Use the method declared by the API contract.', 'GET /v1/customers/cus_101'],
      ['Add the required header', 'RelayDesk expects a bearer credential in the Authorization header. The practice console supplies a fake token for a read-only role. Real tokens belong in an approved secret store. Keep them out of URLs, screenshots, and support tickets.', 'Authorization: Bearer demo-read-token'],
      ['Verify the response', 'Check the status and compare the response body with the customer you intended to read. In RelayDesk, 401 points to missing or invalid credentials, 403 to insufficient permissions, and 404 to an unknown resource. Save the request ID when escalating a failure.', 'HTTP 200 OK\nX-Request-ID: req_relay_0101\n{ "id": "cus_101", "name": "Northwind Studio" }']
    ],
    task: 'Send a request that returns Northwind Studio’s individual customer record. Try sending the request without credentials first, then fix it.',
    questions: [
      ['You need to confirm the details for cus_101. Which request fits?', ['POST /v1/customers', 'GET /v1/customers/cus_101', 'GET /v1/customers'], 1, 'The individual resource path and GET method read exactly that record.'],
      ['Your request returned 401. What should you check first?', ['The response page size', 'The workspace display name', 'Whether the bearer credential is present and valid'], 2, 'A 401 indicates the request lacks valid authentication credentials.'],
      ['The credential is valid, but RelayDesk returned 403. What is the next check?', ['Whether the credential has the required permission', 'Whether the server returned JSON', 'Whether the URL includes a page cursor'], 0, 'The authenticated credential may lack the needed scope.'],
      ['A request returned 200. What confirms it retrieved the intended record?', ['The response was quick', 'The returned id is cus_101', 'The response includes a timestamp'], 1, 'A successful status alone cannot confirm that the response contains the intended customer.'],
      ['What should you share with support to help trace the failed request?', ['The bearer token', 'The workspace password', 'The request ID and status code'], 2, 'The request ID and status help support find the call without exposing credentials.']
    ],
    source: ['MDN · HTTP request methods', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods']
  },
  {
    id: 'json-and-pagination',
    title: 'Read JSON, Filter Results, and Handle Pagination',
    minutes: '15–20 min',
    goal: 'Read a JSON response and retrieve every active customer by following a cursor.',
    scenario: 'Northwind Studio wants a report of active customers. The first response contains fewer records than expected. Inspect the response and fetch every matching page.',
    topics: [
      ['Read the JSON shape', 'RelayDesk places matching records in an array named data. Each object has fields such as id, name, and status. The response also has a next_cursor field. Read fields by their names and use the stable customer ID when reconciling results.', '{ "data": [{ "id": "cus_101", "status": "active" }], "next_cursor": "relay-2" }'],
      ['Filter before paging', 'The status query parameter tells RelayDesk which records to include. The limit parameter caps the size of each page. With status=active&limit=2, the server returns up to two active customers on each request. A short or empty result can be valid.', 'GET /v1/customers?status=active&limit=2'],
      ['Follow the cursor', 'Treat the cursor as an opaque value supplied by the API. Send it on the next call with the same filter and page size. Add each page’s records to your result and stop when next_cursor is null in RelayDesk. Other APIs may use next links or page numbers.', 'GET /v1/customers?status=active&limit=2&cursor=relay-2']
    ],
    task: 'Set the status to active and the page size to 2. Start without a cursor. Follow the cursor returned by page one and confirm you have three distinct active customer records.',
    questions: [
      ['Which request asks RelayDesk for up to two active customers per page?', ['GET /v1/customers?status=active&limit=2', 'GET /v1/customers?limit=2', 'GET /v1/customers?status=inactive&limit=2'], 0, 'The status filter and page size control different parts of the response.'],
      ['Which field contains the customer records?', ['next_cursor', 'limit', 'data'], 2, 'In this API, data is the array of customer records.'],
      ['Page one returned next_cursor = "relay-2". What is the next step?', ['Change the filter to all customers', 'Send relay-2 with the same filter and page size', 'Increment relay-2 to relay-3'], 1, 'Use the server’s cursor exactly as returned and preserve the original query.'],
      ['When is this RelayDesk export complete?', ['When a page returns exactly two records', 'When any request returns HTTP 200', 'When next_cursor is null'], 2, 'RelayDesk uses a null next_cursor to signal the final page.'],
      ['Your report needs one row per customer. Which field is the best way to reconcile records across pages?', ['Customer ID', 'Position in the page', 'Customer display name'], 0, 'The stable ID distinguishes records even when names or positions change.']
    ],
    source: ['GitHub Docs · An example of link-based pagination', 'https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api']
  },
  {
    id: 'webhook-lab',
    title: 'Connect Two Apps with Webhooks',
    minutes: '15–20 min',
    goal: 'Choose an event subscription and configure a simulated receiver that handles repeat deliveries.',
    scenario: 'Northwind Studio’s operations team wants a notification when a new customer is created. Configure RelayDesk to deliver the event to a simulated notification receiver.',
    topics: [
      ['Choose an event and destination', 'With polling, a client asks an API for updates on a timer. With a webhook, the provider sends an HTTP request when an event occurs. Subscribe to customer.created for this workflow and use the receiver’s HTTPS URL.', 'POST https://notify.example/relaydesk\nEvent: customer.created'],
      ['Check the source and event', 'Use the provider’s signature verification procedure before acting on the event. Inspect the event type and customer ID after verifying the signature. In this simulation, a switch represents signature verification. In production, use the provider’s signature scheme and keep the signing secret private.', '{ "type": "customer.created", "data": { "id": "cus_101" } }'],
      ['Handle repeat deliveries', 'A sender may redeliver when an acknowledgement is lost or a delivery is retried. RelayDesk repeats the same delivery ID in this exercise. Recognize that ID and acknowledge the repeat without sending a second notification. In production, persist the delivery ID and work together safely so concurrent retries cannot trigger the action twice.', 'Delivery ID: delivery_101\nFirst delivery: 202 Accepted\nRepeat delivery: 200 OK · already processed']
    ],
    task: 'Subscribe to customer.created, require a valid signature, and ignore previously processed delivery IDs. Send a new customer event, redeliver it with the same ID, then send an invalid-signature event.',
    questions: [
      ['Which event should the receiver handle for a new customer notification?', ['customer.updated', 'customer.created', 'invoice.paid'], 1, 'Subscribe to the event that matches the business trigger.'],
      ['What should the receiver verify before processing a delivery?', ['The customer name is unique', 'The payload is shorter than one page', 'The signature is valid according to the provider’s process'], 2, 'A verified signature lets the receiver check the delivery source and integrity.'],
      ['RelayDesk redelivers an event with the same delivery ID. What should happen?', ['Acknowledge it without sending another notification', 'Send a second notification', 'Create a new delivery ID on the receiver'], 0, 'Recognize the original ID and avoid repeating the side effect.'],
      ['A signed customer.updated event reaches a receiver configured for customer.created. What should it do?', ['Send the same notification as usual', 'Skip the notification and record the unexpected event', 'Disable signature verification'], 1, 'Checking the event type protects the workflow from unrelated deliveries.'],
      ['How does this webhook workflow differ from polling?', ['It requires a page cursor for every delivery', 'The receiver must repeatedly request the latest event', 'The provider sends a request when a subscribed event occurs'], 2, 'Event-driven delivery starts with the provider when the event occurs.']
    ],
    source: ['GitHub Docs · Webhook best practices', 'https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks']
  }
];
