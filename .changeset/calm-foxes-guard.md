---
"@frontify/frontify-cli": patch
---

fix: only send the stored login token to the instance it was issued for

`deploy`, `publish` and `verify-manifest` no longer fall back to the stored access token when `--instance` names a different instance than the one you logged in to. Pass `--token` for that instance, or log in to it. The `--instance` value is now validated the same way as in `login`, and a value that contains credentials (`user@host`) is rejected.
