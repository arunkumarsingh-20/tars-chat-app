"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { useUser } from "@clerk/nextjs";

export default function ChatArea({ conversationId, onBack }: { conversationId: Id<"conversations">; onBack: () => void }) {
    const { user } = useUser();

    const [newMessage, setNewMessage] = useState("");

    // =========================
    // Refs
    // =========================
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const userScrollingRef = useRef(false);

    // =========================
    // Smart Scroll State
    // =========================
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [hasNewMessages, setHasNewMessages] = useState(false);
    const [activeEmojiMenu, setActiveEmojiMenu] = useState<string | null>(null);
    const ALLOWED_EMOJIS = ['👍', '❤️', '😂', '😮', '😢'];
    const [isSending, setIsSending] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);

    // =========================
    // Queries
    // =========================
    const messages = useQuery(api.messages.list, { conversationId });
    const allUsers = useQuery(api.users.getUsers);
    const conversation = useQuery(api.conversations.get, {
        conversationId,
    });

    // =========================
    // Mutations
    // =========================
    const sendMessage = useMutation(api.messages.send);
    const setTyping = useMutation(api.conversations.setTyping);
    const markAsRead = useMutation(api.messages.markAsRead);
    const softDeleteMessage = useMutation(api.messages.softDelete);
    const toggleReaction = useMutation(api.messages.toggleReaction);

    // =========================
    // Mark as read
    // =========================
    useEffect(() => {
        if (messages && messages.length > 0) {
            markAsRead({ conversationId });
        }
    }, [messages, conversationId, markAsRead]);

    // =========================
    // Manual Scroll To Bottom
    // =========================
    const scrollToBottom = () => {
        const el = scrollContainerRef.current;
        if (!el) return;

        el.scrollTo({
            top: el.scrollHeight,
            behavior: "smooth",
        });

        setHasNewMessages(false);
    };
    // // NEW: Close emoji menu when clicking outside
    // useEffect(() => {
    //     const handleClickOutside = () => setActiveEmojiMenu(null);
    //     document.addEventListener("click", handleClickOutside);
    //     return () => document.removeEventListener("click", handleClickOutside);
    // }, []);

    // =========================
    // Smart Auto Scroll
    // =========================
    useEffect(() => {
        if (!messages) return;

        if (isAtBottom && !userScrollingRef.current) {
            scrollToBottom();
        } else {
            const latestMessage = messages[messages.length - 1];

            if (latestMessage?.sender !== user?.id) {
                setHasNewMessages(true);
            }
        }
    }, [messages, isAtBottom, user?.id]);

    // =========================
    // Detect User Scroll
    // =========================
    const handleScroll = () => {
        const el = scrollContainerRef.current;
        if (!el) return;

        userScrollingRef.current = true;

        const { scrollTop, scrollHeight, clientHeight } = el;

        const atBottom =
            scrollHeight - (scrollTop + clientHeight) <= 120;

        setIsAtBottom(atBottom);

        if (atBottom) setHasNewMessages(false);

        if (typingTimeoutRef.current)
            clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            userScrollingRef.current = false;
        }, 150);
    };

    // =========================
    // Smart Timestamp
    // =========================
    const formatSmartTime = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();

        const isToday = date.toDateString() === now.toDateString();
        const isThisYear = date.getFullYear() === now.getFullYear();

        const time = date.toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
        });

        if (isToday) return time;
        if (isThisYear)
            return `${date.toLocaleDateString([], {
                month: "short",
                day: "numeric",
            })}, ${time}`;

        return `${date.toLocaleDateString([], {
            year: "numeric",
            month: "short",
            day: "numeric",
        })}, ${time}`;
    };

    // =========================
    // Send Message
    // =========================
    const handleSend = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!newMessage.trim() || isSending) return;

        setIsSending(true);
        setSendError(null); // Clear any previous errors

        try {
            await sendMessage({ conversationId, content: newMessage });
            setNewMessage("");
            setTyping({ conversationId, typingUser: undefined });
            scrollToBottom();
        } catch (error) {
            console.error("Message Error:", error);
            // NEW: Catch the error and display it to the user
            setSendError("Message failed to send. Check your connection.");
        } finally {
            setIsSending(false);
        }
    };

    // =========================
    // Typing Handler
    // =========================
    const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);

        if (user?.id) {
            setTyping({
                conversationId,
                typingUser: user.id,
            });
        }

        if (typingTimeoutRef.current)
            clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            setTyping({
                conversationId,
                typingUser: undefined,
            });
        }, 1500);
    };

    if (messages === undefined) {
        return (
            <div className="flex flex-col flex-1 h-full bg-[#efeae2] relative p-4 space-y-6 overflow-hidden">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"} animate-pulse`}>
                        <div className={`h-12 rounded-lg ${i % 2 === 0 ? "w-1/3 bg-white" : "w-1/2 bg-[#d9fdd3]"} opacity-70`}></div>
                    </div>
                ))}
            </div>
        );
    }

    const isOtherUserTyping =
        conversation?.typingUser &&
        conversation.typingUser !== user?.id;

    return (
        <div className="flex flex-col flex-1 h-full bg-[#efeae2] relative">

            {/* NEW: Mobile Header with Back Button (Feature 6) */}
            <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center shadow-sm z-10 md:hidden">
                <button
                    onClick={onBack}
                    className="flex items-center text-blue-600 font-semibold hover:bg-blue-50 px-3 py-1.5 rounded-full transition -ml-2"
                >
                    <span className="text-xl mr-1">←</span> Back
                </button>
            </div>

            {/* ================= Messages ================= */}
            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 p-4 overflow-y-auto space-y-4 overflow-anchor-none"
            >
                {/* NEW: Invisible overlay that catches clicks to close the menu */}
                {activeEmojiMenu && (
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setActiveEmojiMenu(null)}
                    />
                )}
                {messages.length === 0 && (
                    <div className="text-center text-gray-500 mt-10">
                        No messages yet. Say hi!
                    </div>
                )}

                {messages.map((msg) => {
                    // Match the sender ID to our user list
                    const isMe = msg.sender === user?.id;
                    const sender = allUsers?.find((u) => u.clerkId === msg.sender);

                    return (
                        <div
                            key={msg._id}
                            // ADDED: gap-2 to create space between the avatar and the message bubble
                            className={`flex ${isMe ? "justify-end" : "justify-start"} gap-2 group relative 
                            ${msg.reactions && msg.reactions.length > 0 ? "mb-6" : "mb-1"}`}
                        >

                            {/* The Emoji Picker Popup */}
                            {activeEmojiMenu === msg._id && !msg.isDeleted && (
                                <div
                                    className={`absolute -top-10 z-20 bg-white border border-gray-200 shadow-lg rounded-full px-2 py-1 flex gap-1 animate-in fade-in zoom-in duration-200
                                    ${isMe ? "right-0" : "left-10"}`} // Shifted left slightly to account for avatar
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {ALLOWED_EMOJIS.map((emoji) => (
                                        <button
                                            key={emoji}
                                            onClick={() => {
                                                toggleReaction({ messageId: msg._id, emoji });
                                                setActiveEmojiMenu(null);
                                            }}
                                            className="hover:bg-gray-100 rounded-full p-1 text-lg transition-transform hover:scale-125"
                                        >
                                            {emoji}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* NEW: Profile Picture for incoming messages */}
                            {!isMe && (
                                <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-gray-500 shadow-sm mt-0.5">
                                    {sender?.imageUrl ? (
                                        <img
                                            src={sender.imageUrl}
                                            alt={sender?.name || "User"}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        sender?.name ? sender.name[0].toUpperCase() : "?"
                                    )}
                                </div>
                            )}

                            {/* The Bubble */}
                            <div
                                className={`max-w-[75%] md:max-w-[60%] relative px-3 pt-2 pb-1 text-[15px] shadow-sm flex flex-col
                                ${isMe
                                        ? "bg-[#d9fdd3] text-[#111b21] rounded-lg rounded-tr-none border border-gray-100"
                                        : "bg-[#d9fdd3] text-[#111b21] rounded-lg rounded-tl-none border border-gray-100"
                                    }`}
                            >
                                {/* Display Sender Name for incoming messages */}
                                {!isMe && !msg.isDeleted && (
                                    <p className="text-[12px] font-bold text-[#ea0038] mb-0.5 leading-tight">
                                        {sender?.name || "Unknown User"}
                                    </p>
                                )}

                                {/* The Content */}
                                {msg.isDeleted ? (
                                    <p className="italic text-gray-500 text-sm flex items-center gap-1">
                                        <span className="text-gray-400"></span> This message was deleted
                                    </p>
                                ) : (
                                    <p className="leading-relaxed break-words pr-2">{msg.content}</p>
                                )}

                                {/* The Footer (Time, Delete Icon, and Read Receipts) */}
                                <div className="flex items-center justify-end gap-1 mt-1 -mb-1 ml-4 self-end">
                                    {/* Hover Smile Icon for Reactions */}
                                    {!msg.isDeleted && (
                                        <button
                                            onClick={() => setActiveEmojiMenu(activeEmojiMenu === msg._id ? null : msg._id)}
                                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-500 transition-opacity mr-1 relative z-20"
                                            title="React"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm3.65 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Z" />
                                            </svg>
                                        </button>
                                    )}
                                    {/* Hover Trash Icon for Delete */}
                                    {!msg.isDeleted && (
                                        <button
                                            onClick={() => softDeleteMessage({ messageId: msg._id })}
                                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity mr-1"
                                            title="Delete"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                            </svg>
                                        </button>
                                    )}

                                    {/* Timestamp and Read Receipts */}
                                    <div className="flex items-end gap-1 ml-1">
                                        <span className="text-[11px] text-gray-500 font-medium">
                                            {formatSmartTime(msg._creationTime)}
                                        </span>

                                        {/* WhatsApp-style Double Ticks */}
                                        {isMe && !msg.isDeleted && (
                                            <span className={`inline-block mb-[2px] ${msg.isRead ? "text-[#53bdeb]" : "text-[#8696a0]"}`}>
                                                <svg viewBox="0 0 16 15" width="16" height="15" fill="currentColor">
                                                    <path d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.54l1.32 1.267c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.1 0l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.72a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"></path>
                                                </svg>
                                            </span>
                                        )}
                                    </div>

                                    {/* The Active Reactions Display */}
                                    {msg.reactions && msg.reactions.length > 0 && (
                                        <div className={`absolute -bottom-4 flex gap-1 z-10 ${isMe ? "right-4" : "left-4"}`}>
                                            {/* Group identical emojis together and count them */}
                                            {Object.entries(
                                                msg.reactions.reduce((acc, r) => {
                                                    if (!acc[r.emoji]) acc[r.emoji] = { count: 0, includesMe: false };
                                                    acc[r.emoji].count += 1;
                                                    if (r.userId === user?.id) acc[r.emoji].includesMe = true;
                                                    return acc;
                                                }, {} as Record<string, { count: number; includesMe: boolean }>)
                                            ).map(([emoji, data]) => (
                                                <button
                                                    key={emoji}
                                                    onClick={() => toggleReaction({ messageId: msg._id, emoji })}
                                                    className={`flex items-center gap-1 text-[12px] px-1.5 py-0.5 rounded-full border shadow-sm transition-transform hover:scale-110
                                                    ${data.includesMe ? "border-blue-300 text-blue-700 bg-blue-100" : "border-gray-200 text-gray-600 bg-white"}`}
                                                >
                                                    <span>{emoji}</span>
                                                    {data.count > 1 && <span className="font-semibold">{data.count}</span>}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}

                {isOtherUserTyping && (
                    <div className="flex justify-start">
                        <div className="bg-gray-200 text-gray-500 text-xs italic px-4 py-2 rounded-full animate-pulse">
                            typing...
                        </div>
                    </div>
                )}
            </div>

            {/* Floating New Messages Button */}
            {hasNewMessages && (
                <button
                    onClick={scrollToBottom}
                    className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium hover:bg-blue-700 hover:scale-105 active:scale-95 transition animate-chatBounce cursor-pointer z-50"
                >
                    ↓ New messages
                </button>
            )}

            {/* NEW: Error Banner with Retry Button */}
            {sendError && (
                <div className="bg-red-50 text-red-600 px-4 py-2 text-sm flex justify-between items-center border-t border-red-100">
                    <span>⚠️ {sendError}</span>
                    <button
                        onClick={() => handleSend()}
                        className="font-bold hover:underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* ================= Input ================= */}
            {/* Input Form */}
            <form onSubmit={handleSend} className="p-4 bg-[#f0f2f5] flex gap-2 items-center">
                <input
                    type="text"
                    value={newMessage}
                    onChange={handleTyping}
                    disabled={isSending}
                    placeholder="Type a message"
                    className="flex-1 py-2.5 px-4 bg-white border-none rounded-lg focus:outline-none shadow-sm disabled:opacity-70"
                />
                <button
                    type="submit"
                    disabled={!newMessage.trim() || isSending}
                    className="bg-[#00a884] text-white p-2.5 rounded-full hover:bg-[#008f6f] disabled:opacity-50 transition flex items-center justify-center w-10 h-10 shadow-sm"
                >
                    {isSending ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M1.101 21.757 23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z"></path></svg>
                    )}
                </button>
            </form>
        </div>
    );
}