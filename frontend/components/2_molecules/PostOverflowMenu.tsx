import { Bookmark, EyeOff, Flag, Link2, MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

export function PostOverflowMenu({
  isSaved,
  onToggleSaved,
  onCopyLink,
  onReport,
  onHide,
}: {
  isSaved: boolean;
  onToggleSaved: () => void;
  onCopyLink: () => void;
  onReport: () => void;
  onHide: () => void;
}) {
  return (
    <DropdownMenu
      triggerIcon={<MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
      items={[
        {
          label: "Laporkan postingan",
          icon: <Flag className="h-4 w-4" aria-hidden="true" />,
          onClick: onReport,
          danger: true,
        },
        {
          label: isSaved ? "Hapus dari tersimpan" : "Simpan postingan",
          icon: <Bookmark className="h-4 w-4" aria-hidden="true" />,
          onClick: onToggleSaved,
        },
        {
          label: "Salin tautan",
          icon: <Link2 className="h-4 w-4" aria-hidden="true" />,
          onClick: onCopyLink,
        },
        {
          label: "Sembunyikan postingan",
          icon: <EyeOff className="h-4 w-4" aria-hidden="true" />,
          onClick: onHide,
        },
      ]}
    />
  );
}
