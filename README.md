# Arabic Token Counter

A purely static, client-side token counter using the exact tokenizer for **DeepSeek V4.1 Flash 1214** (`deepseek-ai/DeepSeek-V4.1-Flash-1214`).

Everything runs locally in the visitor's browser via a Web Worker and WebAssembly. No server, no analytics, no text ever leaves the device.

## Features

- Exact token count and token breakdown (with vocabulary IDs) using the official `tokenizer.json`
- Character, non-space character, word, and UTF-8 byte counts
- Dark, responsive UI
- Fully self-contained static assets — no CDN dependencies at runtime

## Deploy to GitHub Pages

1. Create a new repository on GitHub.
2. Upload the **contents** of this folder to the repository root (keep the folder structure, including `.nojekyll` and `vendor/`).
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
5. Save. Your site will be published at `https://<username>.github.io/<repo>/`.

All asset paths are relative, so the site works from a repository subpath as well as a custom domain.

## Run locally

```bash
python3 -m http.server 8080
# then open http://localhost:8080/
```

A local HTTP server is required (opening `index.html` via `file://` will not work because ES modules and WASM are blocked on `file://`).

## Project structure

```
index.html                  Page markup
style.css                   Styles (light/dark)
app.js                      UI logic, stats, debounced requests
worker.js                   Web Worker: loads tokenizer and runs BPE encoding
assets/tokenizer.json       DeepSeek V4.1 Flash 1214 tokenizer (~6.1 MB, ~1.9 MB gzipped)
assets/LICENSE-DeepSeek.txt Tokenizer license (MIT)
vendor/tokenizers-wasm/     Hugging Face tokenizers WebAssembly bindings (Apache-2.0)
.nojekyll                   Tells GitHub Pages to serve files as-is
```

## Notes

- Counts exclude special tokens (`addSpecialTokens: false`), matching the plain text tokenization.
- Billed API output tokens may include hidden reasoning or special tokens; use the provider's `usage` field for exact billing.
- The tokenizer files are pinned copies. To update them, replace `assets/tokenizer.json` with the new `tokenizer.json` from the model repository.
- Licensing: `tokenizer.json` is from `deepseek-ai/DeepSeek-V4.1-Flash-1214` under the MIT license; `tokenizers-wasm` is Apache-2.0. License files are included in `assets/` and `vendor/tokenizers-wasm/`.
