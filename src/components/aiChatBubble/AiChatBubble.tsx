interface AiChatBubbleProps {
  text: string | null;
}

export function AiChatBubble({ text }: AiChatBubbleProps) {
  if (!text) return null;

  return (
    <div
      className="max-w-[230px] px-3 py-1.5 rounded-xl rounded-tl-sm bg-amber-300 text-[#14171A] text-xs font-semibold shadow-lg border border-amber-200/70 leading-snug"
      role="status"
      aria-live="polite"
    >
      {text}
    </div>
  );
}
