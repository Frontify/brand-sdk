---
"@frontify/frontify-cli": minor
---

fix(serve): only let trusted origins read what the development server serves

`frontify-cli serve` used to answer every website with a wildcard CORS header. It now only allows pages on `localhost` and on the instance you are logged in to (`frontify-cli login`), and it no longer serves `.secret.json`. Other Frontify instances are not allowed by default, because every customer can run their own code on theirs. If you open your app on another instance, or you are not logged in, pass the instance with the new `--allowedOrigins` flag:

```sh
frontify-cli serve --allowedOrigins=weare.frontify.com,brand.example.com
```
