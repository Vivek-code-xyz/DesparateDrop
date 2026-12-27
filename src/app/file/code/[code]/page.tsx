import { FileReceiver } from "@/components/FileReceiver";

export default async function FileByCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <FileReceiver code={code} />;
}
