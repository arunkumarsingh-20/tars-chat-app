"use client";

import { SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState, useEffect } from "react";
import ChatArea from "../../components/ChatArea";

export default function Home() {
  /* ================= AUTH ================= */
  const { user, isLoaded } = useUser();

  /* ================= QUERIES ================= */
  const otherUsers = useQuery(api.users.getUsers);
  const unreadCounts = useQuery(api.messages.getUnreadCounts) || {};
  const myGroups = useQuery(api.conversations.getMyGroups) || [];

  /* ================= STATE ================= */
  const [activeConversationId, setActiveConversationId] =
    useState<Id<"conversations"> | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);


  /* ================= MUTATIONS ================= */
  const createOrGetConversation =
    useMutation(api.conversations.createOrGet);

  const updateStatus =
    useMutation(api.users.updateStatus);

  const createGroup =
    useMutation(api.conversations.createGroup);

  /* ================= ONLINE STATUS ================= */
  useEffect(() => {
    if (!user) return;

    updateStatus({ isOnline: true });

    const handleBeforeUnload = () => {
      updateStatus({ isOnline: false });
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      updateStatus({ isOnline: false });
    };
  }, [user, updateStatus]);

  /* ================= GROUP HELPERS ================= */
  const toggleUserSelection = (userId: string) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      alert("⚠️ Please type a name for your group!");
      return;
    }
    if (selectedUsers.length < 2) {
      alert("⚠️ You need to select at least 2 other people!");
      return;
    }

    try {
      console.log("Sending to database...", { name: groupName, participants: selectedUsers });

      await createGroup({ name: groupName, participants: selectedUsers });

      // NEW: A loud success message!
      alert(`✅ Group "${groupName}" was created successfully!`);

      // Reset everything after creation
      setIsCreatingGroup(false);
      setGroupName("");
      setSelectedUsers([]);
    } catch (error) {
      console.error("Failed to create group:", error);
      alert("❌ Error creating group. Check your browser console or terminal.");
    }
  };

  /* ================= START CHAT ================= */
  const handleStartChat = async (otherUserId: string) => {
    const conversationId = await createOrGetConversation({
      otherUserId,
    });
    setActiveConversationId(conversationId);
  };

  /* ================= LOADING ================= */
  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  /* ================= NOT LOGGED ================= */
  if (!user) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 font-sans">

        {/* Decorative Background Blurs */}
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-blue-200 blur-3xl opacity-40 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-indigo-200 blur-3xl opacity-40" />

        {/* Main Content Container */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-3xl mx-auto">

          {/* App Logo/Icon */}
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-xl shadow-blue-500/30">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>

          {/* Typography */}
          <h1 className="mb-4 text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Tars Chat</span>
          </h1>
          <p className="mb-10 text-lg text-slate-600 sm:text-xl max-w-lg">
            Connect instantly, collaborate seamlessly. Join the conversation and experience real-time messaging with your team and friends.
          </p>

          {/* Call to Action Button */}
          <SignInButton mode="modal">
            <button className="group relative inline-flex items-center justify-center gap-3 rounded-full bg-slate-900 px-8 py-4 text-base font-semibold text-white transition-all duration-200 hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/20 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 cursor-pointer">
              Sign In to Get Started
              <svg className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </SignInButton>

          {/* App Feature Highlights */}
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3 border-t border-slate-200 pt-10 w-full">

            {/* Feature 1 */}
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h3 className="text-base font-semibold text-slate-900">Lightning Fast</h3>
              <p className="text-sm text-slate-500 mt-1">Real-time sync across devices.</p>
            </div>

            {/* Feature 2 */}
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              </div>
              <h3 className="text-base font-semibold text-slate-900">Secure & Private</h3>
              <p className="text-sm text-slate-500 mt-1">Your conversations are protected.</p>
            </div>

            {/* Feature 3 */}
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              </div>
              <h3 className="text-base font-semibold text-slate-900">Team Ready</h3>
              <p className="text-sm text-slate-500 mt-1">Built for communities and squads.</p>
            </div>

          </div>
        </div>
      </div>
    );
  }

  /* ================= FILTER USERS ================= */
  const filteredUsers = otherUsers?.filter(
    (u) =>
      u.clerkId !== user.id &&
      u.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /* ================= HELPERS ================= */
  const getGroupMemberNames = (participantIds: string[], maxNames = 3) => {
    if (!participantIds || !otherUsers) return "";

    // 1. Map all IDs to their respective names
    const allNames = participantIds.map((id) => {
      if (id === user.id) return "You";
      const foundUser = otherUsers.find((u) => u.clerkId === id);
      return foundUser ? foundUser.name : "Unknown User";
    });

    // 2. If the group is small, just show everyone
    if (allNames.length <= maxNames) {
      return allNames.join(", ");
    }

    // 3. If the group is large, slice the array and calculate the leftovers
    const visibleNames = allNames.slice(0, maxNames).join(", ");
    const remainingCount = allNames.length - maxNames;

    return `${visibleNames} and ${remainingCount} others`;
  };

  /* ================= UI ================= */
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">

      {/* ================= SIDEBAR ================= */}
      <div className={`${activeConversationId ? "hidden md:flex" : "flex"}
        flex-col w-full md:w-80 lg:w-96 border-r border-gray-200 bg-white`}>

        {/* HEADER */}
        <div className="p-4 bg-[#f0f2f5] flex justify-between items-center border-b">
          <UserButton afterSignOutUrl="/" />

          {/* NEW: App Name centered in the header */}
          <h1 className="text-lg font-bold text-gray-700 tracking-tight">
            Tars Chat App
          </h1>

          <button
            onClick={() => {
              setIsCreatingGroup(!isCreatingGroup);
              setSelectedUsers([]);
              setGroupName("");
            }}
            className="text-sm bg-white border px-3 py-1.5 rounded-md cursor-pointer hover:bg-gray-50 transition"
          >
            {isCreatingGroup ? "Cancel" : "New Group"}
          </button>
        </div>

        {/* SEARCH */}
        <div className="p-4 border-b">
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-100 px-4 py-2 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        {/* GROUP CREATION PANEL */}
        {isCreatingGroup && (
          <div className="p-4 bg-blue-50 border-b animate-in slide-in-from-top-2">
            <input
              type="text"
              placeholder="Group Name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full p-2 mb-3 rounded border border-blue-200 focus:outline-none focus:border-blue-500"
            />

            <p className="text-xs text-blue-600 mb-2 font-medium">
              Select participants ({selectedUsers.length})
            </p>

            {selectedUsers.length >= 2 && (
              <button
                onClick={handleCreateGroup}
                className="w-full bg-[#00a884] text-white py-2 rounded-md hover:bg-[#008f6f] transition font-medium shadow-sm"
              >
                Create "{groupName}"
              </button>
            )}
          </div>
        )}

        {/* LIST AREA (Groups & Users) */}
        <div className="flex-1 overflow-y-auto">

          {/* ================= MY GROUPS SECTION ================= */}
          {!isCreatingGroup && myGroups.length > 0 && (
            <div className="mb-2">
              <h3 className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50">
                My Groups
              </h3>
              {myGroups.map((group) => (
                <div
                  key={group._id}
                  onClick={() => setActiveConversationId(group._id)}
                  className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors
                    ${activeConversationId === group._id ? "bg-gray-100" : "hover:bg-gray-50"}`}
                >
                  {/* Group Avatar Icon */}
                  <div className="w-10 h-10 bg-[#00a884] rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-sm">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"></path>
                    </svg>
                  </div>

                  {/* Group Name & Members */}
                  <div className="flex-1 min-w-0"> {/* min-w-0 ensures truncation works */}
                    <p className="font-semibold text-gray-900 truncate">
                      {group.groupName}
                    </p>
                    <p className="text-xs text-gray-500 truncate pr-2">
                      {getGroupMemberNames(group.participants)}
                    </p>
                  </div>

                  {/* NEW: Group Unread Badge (Red Alert) */}
                  {!isCreatingGroup && unreadCounts[group._id] > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm ml-2">
                      {unreadCounts[group._id]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ================= DIRECT MESSAGES SECTION ================= */}
          <h3 className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 border-y border-gray-200">
            Direct Messages
          </h3>

          {filteredUsers?.map((u) => {
            const isSelected = selectedUsers.includes(u.clerkId);
            const isActive = activeConversationId && !isCreatingGroup; // Add logic to highlight active DM if needed

            return (
              <div
                key={u._id}
                onClick={() =>
                  isCreatingGroup
                    ? toggleUserSelection(u.clerkId)
                    : handleStartChat(u.clerkId)
                }
                className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-50 transition-colors
                  ${isCreatingGroup && isSelected ? "bg-blue-100/50 hover:bg-blue-100" : "hover:bg-gray-50"}
                `}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">

                  {/* Glow Ring (only when online) */}
                  {u.isOnline && (
                    <span className="absolute inset-0 rounded-full ring-2 ring-green-500 animate-pulse pointer-events-none"></span>
                  )}

                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-500 overflow-hidden relative">

                    {u.imageUrl ? (
                      <img
                        src={u.imageUrl}
                        alt={u.name || "User"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      u.name ? u.name[0].toUpperCase() : "?"
                    )}

                    {/* Online Dot */}
                    {u.isOnline && (
                      <span className="absolute bottom-[-2px] right-[-2px] w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full z-10 shadow-md" />
                    )}

                  </div>
                </div>
                {/* Name */}
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{u.name}</p>
                </div>

                {/* Unread Badge */}
                {!isCreatingGroup &&
                  unreadCounts[u.clerkId] > 0 && (
                    <span className="bg-[#00a884] text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
                      {unreadCounts[u.clerkId]}
                    </span>
                  )}

                {/* Checkbox for Group Creation */}
                {isCreatingGroup && (
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors
                    ${isSelected
                        ? "bg-blue-500 border-blue-500 text-white"
                        : "border-gray-300 bg-white"
                      }`}
                  >
                    {isSelected && (
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="3" fill="none"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path></svg>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= CHAT AREA ================= */}
      <div className={`${!activeConversationId ? "hidden md:flex" : "flex"} flex-1 bg-[#efeae2]`}>
        {activeConversationId ? (
          <ChatArea
            conversationId={activeConversationId}
            onBack={() => setActiveConversationId(null)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 bg-[#f0f2f5]">
            <div className="w-24 h-24 bg-gray-200 rounded-full mb-6 flex items-center justify-center">
              <svg viewBox="0 0 24 24" width="40" height="40" fill="#9ca3af"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"></path></svg>
            </div>
            <h2 className="text-2xl font-light text-gray-700">Tars Chat for Web</h2>
            <p className="mt-2 text-sm">Send and receive messages seamlessly.</p>
          </div>
        )}
      </div>
    </div>
  );
}