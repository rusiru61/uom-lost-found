import { useMemo } from "react";

import { itemChatAdapter } from "../api/chat";
import { useChat } from "../hooks/useChat";
import ChatBox from "./ChatBox";

/** The chat between an item's finder and its approved claimant. */
function ChatPanel({ itemId }) {
  const adapter = useMemo(() => itemChatAdapter(itemId), [itemId]);
  const chat = useChat(adapter);

  return <ChatBox chat={chat} />;
}

export default ChatPanel;