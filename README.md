# File Protection Utility

A standalone browser app that encrypts and restores files locally.

## Run

Open `index.html` directly in a modern browser, or serve the folder with:

```powershell
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Format

Protected files use AES-GCM 256-bit encryption with a 250,000-iteration PBKDF2-SHA256 derived key. The original file name and type are stored in an encrypted package header.
