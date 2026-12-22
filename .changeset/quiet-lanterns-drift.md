---
"@frontify/frontify-cli": patch
---

fix(deploy): ship `terser` with the CLI, so `frontify-cli deploy` no longer fails with `terser not found` in a project that does not install `terser` itself
