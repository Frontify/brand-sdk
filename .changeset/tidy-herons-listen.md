---
"@frontify/frontify-cli": minor
---

fix(serve): refuse origins other than localhost and the logged-in instance

`frontify-cli serve` used to answer every website with a wildcard CORS header. It now only allows pages on `localhost` and on the instance you are logged in to (`frontify-cli login`), and it no longer serves `.secret.json`. A page on any other origin can no longer load your app: the browser reports a CORS error there, and `serve` prints the allowed origins when it starts. Other Frontify instances are not allowed by default, because every customer can run their own code on theirs. If you open your app on another instance, or you are not logged in, pass the instance with the new `--allowedOrigins` flag:

```sh
frontify-cli serve --allowedOrigins=weare.frontify.com,brand.example.com
```

Pass each origin on its own. Wildcards such as `*.frontify.com` are not supported, and `serve` warns about every entry it ignores.
