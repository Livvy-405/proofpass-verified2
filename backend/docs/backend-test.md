# ProofPass backend test (no web app)

Date: 2026-05-09

## Server start

From repository root:

- npm run dev --prefix server

## Requests executed

1) Health check

- GET http://localhost:4000/
- Response: ProofPass Backend is running!

2) Mock extraction

- POST http://localhost:4000/api/extract
- Form data: pdf=@/tmp/proofpass-test.pdf, institutionName=Test U
- Response: JSON payload with mocked fields (John Mwale sample data)

3) Share register + retrieve

- POST http://localhost:4000/api/shares/register
- Body: {"credentialCommitment":"abc","encShare3":"enc","ephemeralPubkey3":"epk"}
- Response: {"success":true}

- POST http://localhost:4000/api/shares/retrieve
- Body: {"credentialCommitment":"abc"}
- Response: {"encShare3":"enc","ephemeralPubkey3":"epk"}

4) Issuer create + fetch

- POST http://localhost:4000/api/issuers
- Body: {"name":"Issuer","walletAddress":"Wallet123"}
- Response: issuer record with id and createdAt

- GET http://localhost:4000/api/issuers/Wallet123
- Response: same issuer record

5) Credential create + fetch by issuer

- POST http://localhost:4000/api/credentials
- Body: {"issuerId":"issuer1","studentName":"A","studentWallet":"W","credentialHash":"h"}
- Response: credential record with id and issuedAt

- GET http://localhost:4000/api/credentials/issuer/issuer1
- Response: array with the credential record

6) Notification email

- POST http://localhost:4000/api/credentials/notify
- Body: {"studentEmail":"test@example.com","studentWallet":"W","accessPassword":"pass","verifyUrl":"http://localhost/verify/abc","institution":"Test U"}
- Response: {"success":true,"messageId":"<452acc18-b701-b527-c6b9-12e2d1bc024f@proofpass.local>","previewUrl":"https://ethereal.email/message/af8xp77r6kD8bPZdaf8xrChFyOC.QB"}

## Notes

- The test uses the in-memory store, so data resets on restart.
- A deprecation warning for the Node punycode module was logged when the server started.
