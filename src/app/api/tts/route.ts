import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, accent, gender, tone } = body;

    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json(
        { error: "النص المطلوب للتحويل فارغ أو غير صالح." },
        { status: 400 }
      );
    }

    // Get ElevenLabs API Key
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey || apiKey === "your_elevenlabs_api_key_here") {
      return NextResponse.json(
        { 
          error: "لم يتم العثور على مفتاح ElevenLabs API (ELEVENLABS_API_KEY) في الخادم. يرجى تهيئة ملف .env.local بمفتاح صالح." 
        },
        { status: 500 }
      );
    }

    // ElevenLabs Voice ID mapping based on selected gender and dialect
    // Using high-fidelity multilingual-supported pre-made voices
    let voiceId = "21m00Tcm4TlvDq8ikWAM"; // Default Female (Rachel - excellent multilingual)

    if (accent === "en-US") {
      // US English: Adam (Male) / Rachel (Female)
      voiceId = gender === "MALE" ? "pNInz6obpgDQGcFmaJgB" : "21m00Tcm4TlvDq8ikWAM";
    } else if (accent === "en-GB") {
      // UK English: Antoni (Male) / Domi (Female)
      voiceId = gender === "MALE" ? "ErXwobaYiN019PkySvjV" : "AZnzlk1XfgwUeCwQMBrg";
    } else {
      // Arabic dialects (MSA, Saudi/Gulf, Egyptian, Levantine)
      // eleven_multilingual_v2 models support beautiful Arabic accents on top of these premium pre-made voice textures
      if (gender === "MALE") {
        // Antoni (Deep, professional) or Adam (Warm, expressive)
        voiceId = accent === "ar-EG" ? "pNInz6obpgDQGcFmaJgB" : "ErXwobaYiN019PkySvjV";
      } else {
        // Rachel (Clear, standard), Glinda (Friendly, conversational), Bella (Soft, sweet)
        if (accent === "ar-EG") {
          voiceId = "z9fAnwMTqkuZ6Z513Csi"; // Glinda
        } else if (accent === "ar-SA" || accent === "ar-JO") {
          voiceId = "EXAVITQu4vr4xnSDxMaL"; // Bella
        } else {
          voiceId = "21m00Tcm4TlvDq8ikWAM"; // Rachel (Default MSA)
        }
      }
    }

    // Map stability and similarity settings to the selected Tone
    let stability = 0.5;
    let similarityBoost = 0.75;

    switch (tone) {
      case "professional":
        stability = 0.75;
        similarityBoost = 0.75;
        break;
      case "natural":
        // Lower stability makes the model more expressive with wider intonation changes
        stability = 0.45;
        similarityBoost = 0.85;
        break;
      case "narrative":
        // Slower cadence, more consistent and deeper
        stability = 0.85;
        similarityBoost = 0.70;
        break;
      default:
        stability = 0.5;
        similarityBoost = 0.75;
    }

    // Connect to ElevenLabs Text-to-Speech API
    // Setting optimize_streaming_latency=2 for very fast server response
    const elevenLabsUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?optimize_streaming_latency=2`;

    const response = await fetch(elevenLabsUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text: text.trim(),
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability,
          similarity_boost: similarityBoost,
          style: 0.0,
          use_speaker_boost: true,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("ElevenLabs API Error Status:", response.status, errorData);
      
      const errMsg = errorData.detail?.message || "خطأ مجهول في خوادم ElevenLabs";
      
      if (response.status === 401) {
        return NextResponse.json(
          { error: "فشل التحقق من الهوية (401): مفتاح الـ ElevenLabs API الخاص بك غير صالح أو غير نشط حالياً." },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { error: `فشل خادم تحويل النص إلى صوت (ElevenLabs): ${errMsg}` },
        { status: response.status }
      );
    }

    // Read the voice audio stream
    const audioBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(audioBuffer);

    // Stream the premium high-fidelity audio stream to the client
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": buffer.length.toString(),
        "Content-Disposition": 'attachment; filename="elevenlabs-voice-synthesis.mp3"',
      },
    });

  } catch (error: any) {
    console.error("Critical ElevenLabs API Route Error:", error);
    return NextResponse.json(
      { error: `حدث خطأ داخلي في النظام: ${error.message || error}` },
      { status: 500 }
    );
  }
}
