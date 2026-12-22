"use client";
import { Dialog as Modal } from "radix-ui";
import { X } from "lucide-react";
import { Button } from "./button";
export function Dialog({
  title,
  description,
  trigger,
  children,
  open,
  onOpenChange,
  drawer = false,
  wide = false,
}: {
  title: string;
  description: string;
  trigger: React.ReactElement;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  drawer?: boolean;
  wide?: boolean;
}) {
  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Trigger asChild>{trigger}</Modal.Trigger>
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-40 bg-[#092a2c]/40" />
        <Modal.Content
          className={
            drawer
              ? "fixed inset-y-0 left-0 z-50 w-[min(310px,92vw)] overflow-y-auto bg-white p-5"
              : wide
                ? "fixed top-1/2 left-1/2 z-50 max-h-[94dvh] w-[min(1080px,96vw)] -translate-1/2 overflow-auto rounded-2xl bg-white p-3 shadow-xl sm:p-5"
                : "fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(460px,92vw)] -translate-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-xl"
          }
        >
          <Modal.Title className="mr-10 wrap-anywhere text-xl">
            {title}
          </Modal.Title>
          <Modal.Description className="detail mt-2 mb-5">
            {description}
          </Modal.Description>
          <Modal.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3"
              aria-label="Close"
            >
              <X />
            </Button>
          </Modal.Close>
          {children}
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
