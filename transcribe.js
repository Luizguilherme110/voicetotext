const fs = require("fs");
const path = require("path");
const fetch = require("node-fetch");
const FormData = require("form-data");
require("dotenv").config();

const AUDIO_PATH = process.argv[2];

const args = process.argv.slice(3);
const getArgValue = (flag) => {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  return args[index + 1];
};

if (!AUDIO_PATH) {
  console.error(
    "Usage: node transcribe.js <path/to/audio> [--out output.txt] [--language pt] [--timestamps] [--srt output.srt] [--vtt output.vtt] [--summary] [--summary-out summary.txt]"
  );
  process.exit(1);
}

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in environment.");
  process.exit(1);
}

const model = process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe";
const languageFromEnv = process.env.OPENAI_TRANSCRIBE_LANGUAGE; // optional, e.g. 'pt'
const summaryModel = process.env.OPENAI_SUMMARY_MODEL || "gpt-4.1-mini";

const outputPath = getArgValue("--out");
const languageArg = getArgValue("--language");
const wantTimestamps = args.includes("--timestamps");
const srtPath = getArgValue("--srt");
const vttPath = getArgValue("--vtt");
const wantSummary = args.includes("--summary");
const summaryOutPath = getArgValue("--summary-out");
const language = languageArg || languageFromEnv; // undefined means auto-detect

const needsSegments = wantTimestamps || Boolean(srtPath) || Boolean(vttPath);

const toSrtTimestamp = (seconds) => {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const msRest = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s
  ).padStart(2, "0")},${String(msRest).padStart(3, "0")}`;
};

const toVttTimestamp = (seconds) => {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const msRest = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s
  ).padStart(2, "0")}.${String(msRest).padStart(3, "0")}`;
};

const buildSrt = (segments) =>
  segments
    .map((s, i) => {
      const start = toSrtTimestamp(s.start);
      const end = toSrtTimestamp(s.end);
      return `${i + 1}\n${start} --> ${end}\n${s.text.trim()}\n`;
    })
    .join("\n");

const buildVtt = (segments) =>
  [
    "WEBVTT",
    "",
    ...segments.map((s) => {
      const start = toVttTimestamp(s.start);
      const end = toVttTimestamp(s.end);
      return `${start} --> ${end}\n${s.text.trim()}\n`;
    }),
  ].join("\n");

const summarizeText = async (text) => {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: summaryModel,
      input:
        "Resuma o texto a seguir em PT-BR, em 3 a 5 bullet points claros e objetivos:\n\n" +
        text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Summary API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.output_text || "";
};

async function main() {
  const filePath = path.resolve(AUDIO_PATH);
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  const form = new FormData();
  form.append("file", fs.createReadStream(filePath));
  form.append("model", model);
  if (language) form.append("language", language);
  if (needsSegments) {
    form.append("response_format", "verbose_json");
    form.append("timestamp_granularities[]", "segment");
  }

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      ...form.getHeaders(),
    },
    body: form,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`API error (${response.status}): ${errorText}`);
    process.exit(1);
  }

  const data = await response.json();

  const text = data.text || "";

  if (needsSegments && Array.isArray(data.segments)) {
    if (wantTimestamps) {
      const lines = data.segments
        .map(
          (s) =>
            `[${s.start.toFixed(2)}-${s.end.toFixed(2)}] ${s.text.trim()}`
        )
        .join("\n");

      if (outputPath) {
        fs.writeFileSync(outputPath, lines, "utf8");
        console.log(`Saved transcript to ${outputPath}`);
      } else {
        console.log(lines);
      }
    } else if (outputPath) {
      fs.writeFileSync(outputPath, text, "utf8");
      console.log(`Saved transcript to ${outputPath}`);
    } else {
      console.log(text || data);
    }

    if (srtPath) {
      fs.writeFileSync(srtPath, buildSrt(data.segments), "utf8");
      console.log(`Saved SRT to ${srtPath}`);
    }

    if (vttPath) {
      fs.writeFileSync(vttPath, buildVtt(data.segments), "utf8");
      console.log(`Saved VTT to ${vttPath}`);
    }
  } else {
    if (outputPath) {
      fs.writeFileSync(outputPath, text, "utf8");
      console.log(`Saved transcript to ${outputPath}`);
    } else {
      console.log(text || data);
    }
  }

  if (wantSummary && text) {
    const summary = await summarizeText(text);
    if (summaryOutPath) {
      fs.writeFileSync(summaryOutPath, summary, "utf8");
      console.log(`Saved summary to ${summaryOutPath}`);
    } else {
      console.log("\nResumo:\n" + summary);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
