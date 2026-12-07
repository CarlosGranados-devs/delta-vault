"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/types";

interface RunOptions {
  onSuccess?: () => void;
  success?: string;
}

export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<ActionResult>, options: RunOptions = {}) => {
    startTransition(async () => {
      try {
        const result = await fn();
        if (!result.ok) {
          toast.error(result.error ?? "No se pudo completar la operación.");
          return;
        }
        toast.success(result.message ?? options.success ?? "Guardado correctamente.");
        options.onSuccess?.();
        router.refresh();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Error de conexión. Intenta de nuevo."
        );
      }
    });
  };

  return { pending, run };
}
