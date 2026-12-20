# Security policy

The main branch is the current security target. Use GitHub private vulnerability reporting when enabled, or contact a maintainer privately through a verified profile. Do not disclose exploits, personal data or credentials in issues. Include the affected commit, expected behavior, impact and a minimal synthetic reproduction. Coordinate public disclosure after a fix.

Deploy the server behind authenticated HTTPS infrastructure. Restrict origins and quotas, keep secrets in the server environment and deploy one instance per project. Only load reviewed public knowledge. All clients can query it. Rate limits and CORS do not provide authorization.

Treat website data and model output as untrusted. Never grant permissions based on a guide or chat. Require host-side checks and explicit authorization for sensitive actions. A confirmed tool may still contain malicious parameters. Use schemas that reject unexpected properties and check all arguments at the service boundary. Cancellation cannot reverse side effects.

Exclude private subtrees before sending any context. Heuristics cannot recognize every credential, identifier or private label. Use dedicated test accounts with disposable data and keep scanner artifacts outside public directories. See [runtime privacy](apps/docs/safety.md).
