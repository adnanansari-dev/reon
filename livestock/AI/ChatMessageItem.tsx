"use client";

import React, { useState } from "react";
import { User, Bot, Volume2, Edit2, Check, X, Phone, MapPin, Star, ExternalLink } from "lucide-react";

export interface Vet {
  id: string;
  name: string;
  clinic: string;
  phone: string;
  rating: number;
  distance: string;
}

export interface MessageAction {
  type: "NAVIGATE";
  label?: string;
  target: string;
}

export interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  speech?: string;
  timestamp: string;
  action?: MessageAction | null;
  vets?: Vet[];
}

interface UserProfile {
  name?: string | null;
  image?: string | null;
}

interface ChatMessageItemProps {
  message: Message;
  user?: UserProfile;
  onEditMessage?: (id: string, newText: string) => void;
  onSpeak?: (text: string) => void;
}

export default function ChatMessageItem({
  message,
  user,
  onEditMessage,
  onSpeak,
}: ChatMessageItemProps) {
  const isUser = message.sender === "user";
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);

  const handleSaveEdit = () => {
    if (onEditMessage && editText.trim()) {
      onEditMessage(message.id, editText);
      setIsEditing(false);
    }
  };

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"} my-2`}>
      {/* AI Avatar */}
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      {/* Message Content Bubble */}
      <div className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${
        isUser 
          ? "bg-blue-600 text-white rounded-tr-none" 
          : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none"
      }`}>
        <div className="flex items-center justify-between gap-4 mb-1 border-b border-slate-100 dark:border-slate-800/60 pb-1">
          <span className="text-[11px] font-semibold opacity-75">
            {isUser ? user?.name || "You" : "VetMate.AI"}
          </span>
          <span className="text-[10px] opacity-60">{message.timestamp}</span>
        </div>

        {isEditing ? (
          <div className="space-y-2 mt-2">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-2 rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2}
            />
            <div className="flex justify-end gap-1">
              <button 
                onClick={() => setIsEditing(false)} 
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
              <button 
                onClick={handleSaveEdit} 
                className="p-1 rounded text-blue-600 hover:text-blue-700"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="text-sm whitespace-pre-wrap leading-relaxed">
            {message.text}
          </div>
        )}

        {/* Action Button Navigation Trigger */}
        {message.action && message.action.type === "NAVIGATE" && (
          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <a
              href={message.action.target}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 text-xs font-medium rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
            >
              <span>{message.action.label || "View Page"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {/* Vet Recommendations Cards */}
        {message.vets && message.vets.length > 0 && (
          <div className="mt-3 space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500">Nearby Recommended Veterinarians:</p>
            {message.vets.map((vet) => (
              <div key={vet.id} className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs space-y-1">
                <div className="flex justify-between items-start font-semibold text-slate-800 dark:text-slate-200">
                  <span>{vet.name}</span>
                  <span className="flex items-center gap-0.5 text-amber-500">
                    <Star className="h-3 w-3 fill-amber-500" /> {vet.rating}
                  </span>
                </div>
                <p className="text-slate-500">{vet.clinic}</p>
                <div className="flex justify-between items-center pt-1 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {vet.distance}
                  </span>
                  <a href={`tel:${vet.phone}`} className="flex items-center gap-1 text-blue-600 font-semibold hover:underline">
                    <Phone className="h-3 w-3" /> {vet.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Toolbar */}
        {!isEditing && (
          <div className="flex items-center justify-end gap-2 mt-2 pt-1 opacity-70 hover:opacity-100 transition-opacity">
            {onSpeak && message.speech && (
              <button
                onClick={() => onSpeak(message.speech || message.text)}
                title="Listen to message"
                className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded transition-colors"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            )}
            {isUser && onEditMessage && (
              <button
                onClick={() => setIsEditing(true)}
                title="Edit message"
                className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 font-bold text-xs shadow-sm">
          {user?.image ? (
            <img src={user.image} alt={user.name || "User"} className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
      )}
    </div>
  );
}