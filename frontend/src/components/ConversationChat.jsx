import { useMemo } from "react";

import { conversationChatAdapter } from "../api/conversations";
import { useChat } from "../hooks/useChat";
import ChatBox from "./ChatBox";

/** The chat inside one marketplace conversation. */
function ConversationChat({ conversationId }) {
  const adapter = useMemo(
    () => conversationChatAdapter(conversationId),
    [conversationId]
  );
  const chat = useChat(adapter);

  return <ChatBox chat={chat} title="Messages" />;
}

export default ConversationChat;