import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { text, lang } = await request.json();
    if (!text) {
      return new NextResponse('Missing text', { status: 400 });
    }

    // Split text into maximum 200 character chunks to respect Google TTS limits
    // Match by word boundaries if possible
    const chunks = text.match(/.{1,200}(?:\s|$)/g) || [text];
    const buffers: ArrayBuffer[] = [];

    for (const chunk of chunks) {
      if (!chunk.trim()) continue;
      
      const response = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang || 'en')}&client=tw-ob&q=${encodeURIComponent(chunk.trim())}`);
      
      if (response.ok) {
        buffers.push(await response.arrayBuffer());
      } else {
        console.error("Google TTS Error", response.status);
      }
    }

    if (buffers.length === 0) {
      return new NextResponse('Failed to generate speech', { status: 500 });
    }

    // Concatenate all array buffers into one Uint8Array (works for MP3 audio)
    const totalLength = buffers.reduce((acc, buf) => acc + buf.byteLength, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const buf of buffers) {
      result.set(new Uint8Array(buf), offset);
      offset += buf.byteLength;
    }

    return new NextResponse(result, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': 'attachment; filename="voiceflow-speech.mp3"',
      },
    });
  } catch (error) {
    console.error("TTS API Route Error:", error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
