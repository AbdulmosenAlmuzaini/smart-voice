# Implementation Plan: Smart Voice Platform (منصة الصوت الذكي)

We will build a high-fidelity, premium, responsive web application in Arabic (RTL) for the **Smart Voice Platform (منصة الصوت الذكي)**. The application will leverage **Next.js** (React + Tailwind CSS) as a unified framework to handle both the responsive front-end and the secure server-side AI integrations (Gemini API for Speech-to-Text and Google Cloud TTS API for Text-to-Speech).

---

## User Review Required

> [!IMPORTANT]
> **API Key Permissions & Environment Variables**
> The application requires a Google API Key stored in a `.env` file as `GEMINI_API_KEY`.
> 1. **Gemini API:** Used for STT (Speech-to-Text). It must have permission to access the Gemini Flash/Pro models (e.g. `gemini-1.5-flash`).
> 2. **Text-to-Speech (TTS) API:** Used for TTS. The same API key can access Google Cloud TTS if the "Cloud Text-to-Speech API" is enabled in your Google Cloud Console project. We will implement standard REST calls to `https://texttospeech.googleapis.com` using this API key.
> 
> Please ensure that the **Cloud Text-to-Speech API** is enabled in the Google Cloud Console for the project corresponding to your API key.

> [!TIP]
> **Dialect Adaptability**
> By using Gemini for Speech-to-Text, the platform gains advanced capability in recognizing and transcribing spoken Arabic dialects (Egyptian, Gulf, Levantine, etc.) into clean standard Arabic text. We will structure the backend prompt to optimize for dialect-to-standard transcription.

---

## Open Questions

> [!NOTE]
> 1. **Default Tone Control (TTS):** For Arabic TTS, Google Cloud Wavenet/Neural2 voices are highly professional. We can offer a "Tone" selection (e.g., Professional, Natural, Narrative) which adjusts the speed, pitch, and voice models. Should we include this in the TTS configuration panel?
> 2. **Audio Download Format:** The Google Cloud TTS API supports MP3, WAV, and OGG formats. We plan to return high-quality MP3 as the default, which is highly compatible. Do you require WAV format explicitly? (Note: MP3 is much smaller in size and faster to load).

---

## Proposed Changes

We will initialize a Next.js App Router project in the current directory (`d:\Smart Voice Platform`). This gives us a modern React frontend styled with Tailwind CSS, along with secure Server-Side API routes under `src/app/api/...` to safely execute API calls to Google without exposing your API Key to the browser.

```mermaid
graph TD
    A[Client Browser - Arabic RTL UI] -->|1. Submit Text | B[API Route: /api/tts]
    A -->|2. Upload File / Record Mic| C[API Route: /api/stt]
    
    B -->|Calls Google Cloud TTS API with Key| D[(Google Cloud TTS Service)]
    C -->|Calls Gemini 1.5 Flash with Key| E[(Google AI Studio)]
    
    D -->|Returns Audio Buffer| B
    E -->|Returns High-Accuracy Transcript| C
    
    B -->|Sends MP3 Stream| A
    C -->|Sends Clean Arabic Text| A
```

### Core Components & Directory Structure

#### [NEW] [next.config.ts](file:///d:/Smart%20Voice%20Platform/next.config.ts)
- Base configuration for the Next.js application.

#### [NEW] [.env](file:///d:/Smart%20Voice%20Platform/.env)
- Environment variable configuration file storing `GEMINI_API_KEY`.

#### [NEW] [src/app/layout.tsx](file:///d:/Smart%20Voice%20Platform/src/app/layout.tsx)
- Sets HTML attributes `dir="rtl"` and `lang="ar"` for mandatory Arabic layout.
- Imports `Cairo` from Google Fonts to deliver an outstanding modern Arabic typography experience.
- Provides theme management context (Dark/Light mode).

#### [NEW] [src/app/page.tsx](file:///d:/Smart%20Voice%20Platform/src/app/page.tsx)
- The main entry page containing the responsive layout.
- Styled as a sleek dark-themed workspace (with a Light Mode toggle).
- Features a beautiful header, dynamic tabs to toggle between **Text-to-Speech (تحويل النص إلى صوت)** and **Speech-to-Text (تحويل الصوت إلى نص)**, and live waveform decorations.

#### [NEW] [src/components/TextToSpeech.tsx](file:///d:/Smart%20Voice%20Platform/src/components/TextToSpeech.tsx)
- Contains the TTS interface:
  - High-end multi-line text area supporting paste/type with character counter.
  - Dropdown for language & accent: Modern Standard Arabic (الفصحى), Egyptian, Gulf, Levantine, US English, UK English.
  - Dropdown for Gender: Male (ذكر) / Female (أنثى).
  - Generate button with a futuristic gradient loading animation.
  - Interactive audio player displaying custom visualizers during playback.
  - "Download Audio" button (MP3 format).

#### [NEW] [src/components/SpeechToText.tsx](file:///d:/Smart%20Voice%20Platform/src/components/SpeechToText.tsx)
- Contains the STT interface:
  - Drag-and-drop target for audio files (MP3, WAV, M4A) with dragover states.
  - Microphone recording controls using standard Web Audio & MediaRecorder APIs, complete with a red pulsing recording state and duration timer.
  - Language selection (Arabic / English).
  - Transcribe action triggering a smooth loading animation.
  - Large read-only text container displaying the output transcript.
  - "Copy to Clipboard" button with a success tooltip.

#### [NEW] [src/app/api/tts/route.ts](file:///d:/Smart%20Voice%20Platform/src/app/api/tts/route.ts)
- Backend endpoint that handles TTS synthesis requests.
- Maps user accent and gender selections to specific high-fidelity Google Cloud voices:
  - `ar-XA-Wavenet-A` (Female, Arabic)
  - `ar-XA-Wavenet-B` (Male, Arabic)
  - `en-US-Neural2-F` (Female, US English)
  - `en-US-Neural2-J` (Male, US English)
  - `en-GB-Neural2-A` (Female, UK English)
  - `en-GB-Neural2-B` (Male, UK English)
- Connects securely using `fetch` to `https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GEMINI_API_KEY}`.
- Decodes the base64 audio response and streams the binary MP3 to the client.

#### [NEW] [src/app/api/stt/route.ts](file:///d:/Smart%20Voice%20Platform/src/app/api/stt/route.ts)
- Backend endpoint that receives audio payloads (files or recording blobs).
- Uses the official Google AI Studio interface (`@google/genai` or `@google/generative-ai`) to pass the audio data directly to `gemini-1.5-flash` inside the prompt payload.
- System prompt instructions guide Gemini to act as a precision transcriber that keeps dialactical flavor but formats it in professional, readable text without conversational chatter.

---

## Verification Plan

### Automated Tests
- We will verify that the compilation succeeds by running `npm run build`.
- We will run server-side tests to verify that the API routes correctly format and handle exceptions for missing API keys, oversized files, or invalid voice parameters.

### Manual Verification
1. **Text-to-Speech:**
   - Type dynamic Arabic sentences (e.g., "أهلاً بكم في منصة الصوت الذكي المتميزة") and English sentences.
   - Test generating with different accents and genders.
   - Play and verify the generated voice is clear and natural.
   - Verify downloading works and the saved MP3 file plays locally on the OS.
2. **Speech-to-Text:**
   - Record directly using the microphone for 5-10 seconds in Arabic and English, and click transcribe.
   - Drag and drop an existing MP3/WAV file and transcribe.
   - Verify the generated transcript captures regional slang/dialects accurately and that copying to the clipboard functions.
3. **UI/UX Aesthetics:**
   - Test on various viewport sizes (iPhone, iPad, desktop) to ensure 100% responsiveness.
   - Verify dark and light themes toggle smoothly and adapt properly.
