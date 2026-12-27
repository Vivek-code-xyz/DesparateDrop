import { FileReceiver } from "@/components/FileReceiver";

export default async function FileByIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FileReceiver id={id} />;
}
