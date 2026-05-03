import React, { createContext, useState } from "react";

export const ChatContext = createContext();

const createWelcomeMessage = (id) => ({
  id: `welcome-${id}`,
  text: "Hello! I'm your AI Health Assistant. Tell me about your symptoms or upload a medical report for personalized guidance.",
  sender: "ai",
});

export const ChatProvider = ({ children }) => {
  const [chats, setChats] = useState([
    {
      id: "1",
      title: "New Conversation",
      messages: [createWelcomeMessage("1")],
      createdAt: new Date(),
    },
  ]);
  const [activeChatId, setActiveChatId] = useState("1");

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  const createNewChat = () => {
    const newId = Date.now().toString();
    const newChat = {
      id: newId,
      title: "New Conversation",
      messages: [createWelcomeMessage(newId)],
      createdAt: new Date(),
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(newId);
    return newId;
  };

  const addMessage = (chatId, message) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id === chatId) {
          const updated = {
            ...chat,
            messages: [...chat.messages, message],
          };
          if (message.sender === "user" && chat.title === "New Conversation") {
            updated.title =
              message.text.slice(0, 35) +
              (message.text.length > 35 ? "..." : "");
          }
          return updated;
        }
        return chat;
      }),
    );
  };

  const switchChat = (chatId) => {
    setActiveChatId(chatId);
  };

  const deleteChat = (chatId) => {
    if (chats.length <= 1) {
      const newId = Date.now().toString();
      setChats([
        {
          id: newId,
          title: "New Conversation",
          messages: [createWelcomeMessage(newId)],
          createdAt: new Date(),
        },
      ]);
      setActiveChatId(newId);
      return;
    }
    const remaining = chats.filter((c) => c.id !== chatId);
    setChats(remaining);
    if (chatId === activeChatId) {
      setActiveChatId(remaining[0].id);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        activeChatId,
        createNewChat,
        addMessage,
        switchChat,
        deleteChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};
