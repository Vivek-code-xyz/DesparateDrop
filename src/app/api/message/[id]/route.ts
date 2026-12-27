import { NextRequest, NextResponse } from "next/server";
import { deleteRecord, getRecord, type MessageSession } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getRecord<MessageSession>("message", id);

  if (!session) {
    return NextResponse.json(
      { error: "Note not found or already destroyed." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    content: session.content,
    expiresAt: session.expiresAt,
    destroyOnRead: session.destroyOnRead,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getRecord<MessageSession>("message", id);

  if (!session) {
    return NextResponse.json(
      { error: "Note not found or already destroyed." },
      { status: 404 }
    );
  }

  await deleteRecord("message", id);
  return NextResponse.json({ destroyed: true });
}
