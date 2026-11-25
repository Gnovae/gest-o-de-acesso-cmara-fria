import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function PrivateImage({ uri, className, alt = "" }) {
  const { data } = useQuery({
    queryKey: ["img", uri],
    enabled: Boolean(uri),
    staleTime: 4 * 60 * 1000,
    queryFn: async () => (await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })).signed_url,
  });
  if (!data) {
    return (
      <div className={cn("bg-muted grid place-items-center shrink-0", className)}>
        <UserRound className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }
  return <img src={data} alt={alt} className={cn("object-cover shrink-0", className)} />;
}