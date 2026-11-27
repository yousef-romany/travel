import type { Metadata } from "next";
import ServerNavBar from "@/components/layout/ServerNavBar";
import NotFoundContent, { notFoundMetadata } from "@/components/NotFoundContent";

export const metadata: Metadata = notFoundMetadata;

export default function NotFound() {
  return (
    <>
      <ServerNavBar />
      <NotFoundContent />
    </>
  );
}
