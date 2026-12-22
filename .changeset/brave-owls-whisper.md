---
"@frontify/frontify-cli": patch
---

fix: keep the stored login readable by its owner only

The configuration file that holds the access token is now created with owner-only permissions, and a file written by an earlier version is restricted the next time the CLI runs. `login` no longer stores the refresh token, which the CLI never used, and `logout` now says that the token is removed locally but not revoked on the instance.
