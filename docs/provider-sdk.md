# Experimental provider descriptor SDK

The TypeScript library exposes ProviderRegistry in src/provider-sdk.ts. It starts with the four built-in providers. Trusted callers can register a unique declarative descriptor containing id, command and fixed arguments; preview returns an argument vector with a bounded reference context. No command is executed, no plugin package is imported or installed, and no credentials are distributed.

Example:

```ts
import {ProviderRegistry} from './src/provider-sdk.ts';
const registry = new ProviderRegistry();
registry.register({id:'custom',command:'custom-cli',args:['run']});
console.log(registry.preview('custom','Review the project'));
```

This is not a stable external package API. Custom providers are not accepted by the existing pipeline configuration or scheduler. Execution adapters, capability negotiation, provider-specific permissions, versioning and live compatibility tests are required before public SDK distribution.
