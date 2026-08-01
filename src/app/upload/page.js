import prisma from "@/lib/prisma";
import UploadReview from "@/components/UploadReview";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return <UploadReview categories={categories} />;
}
