# WebAssembly calculator

`calculator.c` contains the recipe calculations compiled to `calculator.wasm`.
The main app loads the module from this folder, and its service worker caches it for offline use.

To rebuild from the `Pizza` directory:

```sh
clang --target=wasm32-unknown-unknown -O2 -nostdlib \
  -Wl,--no-entry -Wl,--export-memory \
  -Wl,--export=calculate -Wl,--export=estimate_preferment_flour \
  -Wl,--strip-all -o WASM/calculator.wasm WASM/calculator.c
```
