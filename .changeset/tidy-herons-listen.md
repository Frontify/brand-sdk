---
"@frontify/frontify-cli": minor
---

fix(serve): only let trusted origins read what the development server serves

`frontify-cli serve` used to answer every website with a wildcard CORS header. It now only allows pages on `localhost`, on `*.frontify.com` and on the instance you are logged in to, and it no longer serves `.secret.json` or `.npmrc`. If your Frontify instance runs on a custom domain and you are not logged in to it, pass the domain with the new `--allowedOrigins` flag:

```sh
frontify-cli serve --allowedOrigins=brand.example.com,guidelines.example.com
```
