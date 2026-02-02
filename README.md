# Voice to Text (Online API)

## Setup

1. Create a `.env` file based on `.env.example` and add your API key.
2. Install dependencies:
   - `npm install`

## Usage

- `node transcribe.js path/to/audio.mp3`
- `node transcribe.js path/to/audio.mp3 --out output.txt`
- `node transcribe.js path/to/audio.mp3 --language pt`
- `node transcribe.js path/to/audio.mp3 --timestamps --out output.txt`
- `node transcribe.js path/to/audio.mp3 --srt output.srt`
- `node transcribe.js path/to/audio.mp3 --vtt output.vtt`
- `node transcribe.js path/to/audio.mp3 --summary --summary-out summary.txt`

You can set optional environment variables:
- `OPENAI_TRANSCRIBE_MODEL` (default: gpt-4o-mini-transcribe)
- `OPENAI_TRANSCRIBE_LANGUAGE` (e.g., `pt`). If not set, language is auto-detected.
- `OPENAI_SUMMARY_MODEL` (default: gpt-4.1-mini)
