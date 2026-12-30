import { NextRequest, NextResponse } from "next/server";
import {
  deleteRecord,
  generateUniqueCode,
  getRecord,
  putRecord,
  type CodeIndex,
  type P2PSession,
} from "@/lib/store";

interface P2PAnswerRecord {
  answer: RTCSessionDescriptionInit;
  receiverCandidates: RTCIceCandidateInit[];
  expiresAt: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const offer = body?.offer ?? null;
    const fileMeta = Array.isArray(body?.fileMeta) ? body.fileMeta : [];

    if (!offer || fileMeta.length === 0) {
      return NextResponse.json(
        { error: "WebRTC offer and file metadata are required." },
        { status: 400 }
      );
    }

    const code = await generateUniqueCode();
    const ttlMin = Number(process.env.SESSION_TTL_P2P_MIN || 10);
    const expiresAt = Date.now() + ttlMin * 60_000;

    const session: P2PSession = {
      code,
      offer,
      answer: null,
      senderCandidates: Array.isArray(body?.senderCandidates)
        ? body.senderCandidates
        : [],
      receiverCandidates: [],
      fileMeta,
      createdAt: Date.now(),
      expiresAt,
    };

    const codeIndex: CodeIndex = {
      id: code,
      kind: "p2p",
      expiresAt,
    };

    await Promise.all([
      putRecord("p2p", code, session),
      putRecord("code", code, codeIndex),
    ]);

    return NextResponse.json({ code, expiresAt });
  } catch (err) {
    console.error("[P2P] Create error:", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("missing permissions")) {
      return NextResponse.json(
        {
          error:
            "Cloudinary API key is missing upload (create) permission. Update CLOUDINARY_API_KEY / SECRET in Vercel.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create P2P transfer room." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") || "";
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Invalid 6-digit code." }, { status: 400 });
  }

  const [session, ansRecord] = await Promise.all([
    getRecord<P2PSession>("p2p", code),
    getRecord<P2PAnswerRecord>("p2p", `${code}-ans`),
  ]);

  if (!session) {
    return NextResponse.json(
      { error: "P2P room not found or expired." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ...session,
    answer: ansRecord?.answer ?? session.answer ?? null,
    receiverCandidates:
      ansRecord?.receiverCandidates ?? session.receiverCandidates ?? [],
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code : "";
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: "Invalid 6-digit code." }, { status: 400 });
    }

    const session = await getRecord<P2PSession>("p2p", code);
    if (!session) {
      return NextResponse.json(
        { error: "P2P room not found or expired." },
        { status: 404 }
      );
    }

    // Store receiver answer in a separate key so sender & receiver never overwrite each other
    if (body.answer || (Array.isArray(body.receiverCandidates) && body.receiverCandidates.length > 0)) {
      const existingAns = await getRecord<P2PAnswerRecord>("p2p", `${code}-ans`);
      const nextAns: P2PAnswerRecord = {
        answer: body.answer ?? existingAns?.answer,
        receiverCandidates: [
          ...(existingAns?.receiverCandidates ?? []),
          ...(Array.isArray(body.receiverCandidates) ? body.receiverCandidates : []),
        ],
        expiresAt: session.expiresAt,
      };
      await putRecord("p2p", `${code}-ans`, nextAns);
    }

    if (Array.isArray(body.senderCandidates) && body.senderCandidates.length > 0) {
      session.senderCandidates.push(...body.senderCandidates);
      await putRecord("p2p", code, session);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[P2P] Patch error:", err);
    return NextResponse.json(
      { error: "Failed to update P2P signal." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") || "";
  if (/^\d{6}$/.test(code)) {
    await Promise.all([
      deleteRecord("p2p", code),
      deleteRecord("p2p", `${code}-ans`),
      deleteRecord("code", code),
    ]);
  }
  return NextResponse.json({ closed: true });
}
