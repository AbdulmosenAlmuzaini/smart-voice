import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    // Check API Key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_google_ai_studio_api_key_here") {
      return NextResponse.json(
        { 
          error: "لم يتم تكوين مفتاح API (GEMINI_API_KEY) في الخادم. يرجى تهيئة ملف .env.local بمفتاح صالح." 
        },
        { status: 500 }
      );
    }

    // Parse multipart form-data
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const language = formData.get("language") as string || "ar";

    if (!file) {
      return NextResponse.json(
        { error: "لم يتم العثور على أي ملف صوتي مرفق." },
        { status: 400 }
      );
    }

    // Size limit check (15MB for direct base64 upload to Gemini)
    const MAX_SIZE = 15 * 1024 * 1024; // 15MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "حجم الملف كبير جداً. الحد الأقصى المسموح به هو 15 ميجابايت." },
        { status: 400 }
      );
    }

    // Verify audio file mime types
    const validMimeTypes = [
      "audio/mp3",
      "audio/mpeg",
      "audio/wav",
      "audio/x-wav",
      "audio/m4a",
      "audio/x-m4a",
      "audio/mp4",
      "audio/webm",
      "audio/ogg",
      "audio/aac"
    ];
    
    // We also support browser audio recordings which are often "audio/webm;codecs=opus" or similar
    const mimeType = file.type.split(";")[0].toLowerCase();
    
    // If the browser reports an empty type (happens with some WAV exports), we fallback to audio/wav
    const finalMimeType = mimeType || "audio/wav";

    // Read file bytes into base64
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);
    const base64Audio = audioBuffer.toString("base64");

    // Initialize Google Generative AI
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Using gemini-1.5-flash which is extremely cost-effective and optimized for fast audio transcription
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Construct the prompt targeting high-accuracy Arabic transcription & regional dialects
    const dialectPrompt = language === "ar" 
      ? `أنت خبير محترف ومتخصص في تفريغ النصوص الصوتية باللغة العربية.
مهمتك هي الاستماع بدقة فائقة إلى الملف الصوتي المرفق وتفريغه بالكامل في نص مكتوب.
يرجى اتباع الإرشادات الصارمة التالية:
1. اكتب التفريغ الصوتي فقط. لا تضف أي تعليقات توضيحية، أو مقدمات، أو تفسيرات، أو جمل مثل "التفريغ هو:"، فقط ابدأ بكتابة النص المسموع مباشرة.
2. يدعم الملف الصوتي لهجات عربية متعددة (مثل المصرية، الخليجية، الشامية، المغربية، الفصحى، وغيرها). يجب عليك تفريغ الكلمات بدقة بالغة وبما يطابق اللفظ المسموع، وكتابتها بالرسم الإملائي العربي الصحيح والمفهوم.
3. التزم بعلامات الترقيم المناسبة (النقطة، الفاصلة، علامات الاستفهام) لتجعل النص سهل القراءة ومنظماً.
4. إذا كان هناك مقاطع باللغة الإنجليزية متداخلة، قم بكتابتها باللغة الإنجليزية كما هي وبحروفها الأصلية.`
      : `You are an expert audio transcription intelligence.
Your task is to transcribe the attached audio with absolute precision.
Please follow these strict guidelines:
1. Output ONLY the transcription. Do NOT include any conversational responses, explanations, introductions, metadata, or formatting tags.
2. Maintain proper punctuation and capitalization for clear readability.
3. If there are words in other languages (like Arabic) mixed in, write them using their proper native alphabets.`;

    // Query Gemini
    const result = await model.generateContent([
      {
        inlineData: {
          data: base64Audio,
          mimeType: finalMimeType
        }
      },
      dialectPrompt
    ]);

    const transcript = result.response.text();

    if (!transcript || transcript.trim() === "") {
      return NextResponse.json(
        { error: "تعذر تفريغ النص من الملف الصوتي. يرجى التأكد من جودة الصوت ووضوحه." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      transcript: transcript.trim(),
      language,
      fileName: file.name,
      fileSize: file.size
    });

  } catch (error: any) {
    console.error("Critical STT API Route Error:", error);
    
    // Provide user-friendly messages for quota and other API errors
    let errorMessage = `حدث خطأ أثناء الاتصال بخادم التفريغ الذكي: ${error.message || error}`;
    if (error.message?.includes("API_KEY_INVALID")) {
      errorMessage = "مفتاح الـ API الخاص بك غير صالح. يرجى التأكد من تهيئة ملف .env.local بمفتاح صحيح من Google AI Studio.";
    } else if (error.status === 429) {
      errorMessage = "لقد تجاوزت حد معدل الطلبات للـ API. يرجى المحاولة مرة أخرى بعد قليل.";
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
