import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { AudioManifest, StoryDefinition } from "../src/types/story";

interface TtsInteraction {
  output_audio?: { data?: string };
}

interface InteractionsApi {
  create(input: {
    model: string;
    input: Array<{
      type: "user_input";
      content: Array<{
        type: "text";
        text: string;
        annotations: Array<{ type: "speech_metadata"; style: string }>;
      }>;
    }>;
    response_format: { type: "audio"; mime_type: "audio/l16"; sample_rate: number };
    generation_config: { speech_config: Array<{ voice: string }> };
  }): Promise<TtsInteraction>;
}

interface GenAIClient {
  interactions: InteractionsApi;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const storyPath = path.join(root, "src/data/scenes.json");
const manifestPath = path.join(root, "src/data/audioManifest.json");
const outputDirectory = path.join(root, "public/audio");

async function encodeOpus(pcm: Buffer, outputPath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-y",
      "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "pipe:0",
      "-c:a", "libopus", "-b:a", "48k", outputPath
    ], { stdio: ["pipe", "inherit", "inherit"] });
    ffmpeg.once("error", reject);
    ffmpeg.once("close", (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`)));
    ffmpeg.stdin.end(pcm);
  });
}

function collectLines(story: StoryDefinition): Map<string, string> {
  const lines = new Map<string, string>();
  Object.values(story.scenes).forEach((scene) => {
    lines.set(scene.dialogue.audioKey, scene.dialogue.text);
    scene.choices.forEach((choice) => lines.set(choice.audioKey, choice.label));
  });
  Object.values(story.feedback).forEach((feedback) => {
    lines.set(feedback.audioKey, `${feedback.title} ${feedback.message}`);
  });
  return lines;
}

async function main(): Promise<void> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is required");
  const story = JSON.parse(await readFile(storyPath, "utf8")) as StoryDefinition;
  const lines = collectLines(story);
  const moduleName = "@google/genai";
  const genai = await import(moduleName) as {
    GoogleGenAI: new (options: { apiKey: string }) => GenAIClient;
  };
  const client = new genai.GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const interactions = client.interactions;
  const model = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts";
  const voice = process.env.GEMINI_TTS_VOICE ?? "Kore";
  const manifest: AudioManifest = {};
  await mkdir(outputDirectory, { recursive: true });

  for (const [audioKey, text] of lines) {
    const interaction = await interactions.create({
      model,
      input: [{
        type: "user_input",
        content: [{
          type: "text",
          text,
          annotations: [{ type: "speech_metadata", style: "Warm, clear, cheerful speech for an elementary English learner." }]
        }]
      }],
      response_format: { type: "audio", mime_type: "audio/l16", sample_rate: 24000 },
      generation_config: { speech_config: [{ voice }] }
    });
    const audioData = interaction.output_audio?.data;
    if (!audioData) throw new Error(`Gemini returned no audio for ${audioKey}`);
    const outputPath = path.join(outputDirectory, `${audioKey}.opus`);
    await encodeOpus(Buffer.from(audioData, "base64"), outputPath);
    manifest[audioKey] = `/audio/${audioKey}.opus`;
    process.stdout.write(`generated ${audioKey}\n`);
  }

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

await main();
