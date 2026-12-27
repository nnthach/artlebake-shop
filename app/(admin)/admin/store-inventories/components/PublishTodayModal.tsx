"use client";

import { authenticatedFetch as fetch } from "@/lib/fastapi/auth-fetch";
import { useState } from "react";
import { Loader2, Store } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useI18n } from "@/context/I18nContext";

interface PublishTodayModalProps {
  onPublished: () => void;
}

export default function PublishTodayModal({
  onPublished,
}: PublishTodayModalProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const handlePublish = async () => {
    try {
      setIsPublishing(true);

      const response = await fetch(
        "/api/admin/store-inventories/publish-available",
        { method: "PATCH" },
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to publish today's stock");
      }

      if (data.updated_count > 0) {
        toast.success(
          `${t("admin.storeInventoriesPage.publishToday.success")} ${data.updated_count}`,
        );
      } else {
        toast.error(t("admin.storeInventoriesPage.publishToday.empty"));
      }
      setOpen(false);
      onPublished();
    } catch (error) {
      console.error("Publish today's stock error:", error);
      toast.error(t("admin.storeInventoriesPage.publishToday.error"));
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Store className="h-4 w-4" />
          {t("admin.storeInventoriesPage.publishToday.trigger")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {t("admin.storeInventoriesPage.publishToday.title")}
          </DialogTitle>
          <DialogDescription>
            {t("admin.storeInventoriesPage.publishToday.description")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isPublishing}>
              {t("admin.storeInventoriesPage.publishToday.cancel")}
            </Button>
          </DialogClose>
          <Button onClick={handlePublish} disabled={isPublishing}>
            {isPublishing && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("admin.storeInventoriesPage.publishToday.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
