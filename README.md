# Voice to Text (API Online)

## Configuração

1. Crie um arquivo `.env` baseado em `.env.example` e adicione sua API key.
2. Instale as dependências:
   - `npm install`

## Uso

- `node transcribe.js path/to/audio.mp3`
- `node transcribe.js path/to/audio.mp3 --out output.txt`
- `node transcribe.js path/to/audio.mp3 --language pt`
- `node transcribe.js path/to/audio.mp3 --timestamps --out output.txt`
- `node transcribe.js path/to/audio.mp3 --srt output.srt`
- `node transcribe.js path/to/audio.mp3 --vtt output.vtt`
- `node transcribe.js path/to/audio.mp3 --summary --summary-out summary.txt`

Você pode definir variáveis de ambiente opcionais:
- `OPENAI_TRANSCRIBE_MODEL` (padrão: gpt-4o-mini-transcribe)
- `OPENAI_TRANSCRIBE_LANGUAGE` (ex.: `pt`). Se não for definido, o idioma é detectado automaticamente.
- `OPENAI_SUMMARY_MODEL` (padrão: gpt-4.1-mini)
