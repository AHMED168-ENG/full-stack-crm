"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Send,
  User as UserIcon,
  MessageSquare,
  CheckCircle2,
  Clock,
  Shield,
  RefreshCw,
} from "lucide-react";
import api from "@/lib/api";
import {
  Lead,
  Message,
  LeadStatus,
  User,
  Role,
  MessageDirection,
} from "@/lib/types";
import { format } from "date-fns";

export default function InboxPage() {
  const [user, setUser] = useState<User | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [newMessage, setNewMessage] = useState("");
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [sending, setSending] = useState(false);

  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auth check
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!storedUser || !token) {
      router.push("/login");
      return;
    }
    setUser(JSON.parse(storedUser));
  }, [router]);

  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const url =
        statusFilter === "ALL" ? "/leads" : `/leads?status=${statusFilter}`;
      const response = await api.get<Lead[]>(url);
      setLeads(response.data);
    } catch (err) {
      console.error("Failed to fetch leads:", err);
    } finally {
      setLoadingLeads(false);
    }
  }, [statusFilter]);

  const fetchLeadsQuiet = useCallback(async () => {
    try {
      const url =
        statusFilter === "ALL" ? "/leads" : `/leads?status=${statusFilter}`;
      const response = await api.get<Lead[]>(url);
      setLeads(response.data);
    } catch (err) {
      console.error("Failed to fetch leads (quiet):", err);
    }
  }, [statusFilter]);

  const fetchMessages = useCallback(async (leadId: string) => {
    try {
      const response = await api.get<Message[]>(`/leads/${leadId}/messages`);
      setMessages(response.data);
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    if (user) {
      fetchLeads();
    }
  }, [user, fetchLeads]);

  // Polling for new leads/messages
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchLeadsQuiet();
      if (selectedLead) {
        fetchMessages(selectedLead.id);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [user, fetchLeadsQuiet, selectedLead, fetchMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectLead = (lead: Lead) => {
    setSelectedLead(lead);
    fetchMessages(lead.id);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newMessage.trim() || sending) return;

    setSending(true);
    try {
      const response = await api.post(`/leads/${selectedLead.id}/messages`, {
        text: newMessage,
      });
      setMessages((prev) => [...prev, response.data]);
      setNewMessage("");
      fetchLeadsQuiet(); // Update lead list (updatedAt)
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  const getStatusIcon = (status: LeadStatus) => {
    switch (status) {
      case LeadStatus.NEW:
        return <Clock className="w-3 h-3 text-blue-500" />;
      case LeadStatus.IN_PROGRESS:
        return <RefreshCw className="w-3 h-3 text-amber-500" />;
      case LeadStatus.CLOSED:
        return <CheckCircle2 className="w-3 h-3 text-emerald-500" />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 text-slate-800">
      {/* Sidebar - Leads List */}
      <div className="w-80 md:w-96 flex flex-col bg-white border-r border-slate-200 shadow-sm">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-blue-600 text-white">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-6 h-6" />
            <h1 className="font-bold text-xl text-white">Meras Inbox</h1>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-blue-700 rounded-full transition"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* User Info */}
        <div className="px-4 py-3 bg-blue-50 border-b border-blue-100 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold uppercase">
            {user?.email[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user?.email}</p>
            <div className="flex items-center space-x-1">
              <span
                className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${user?.role === Role.ADMIN ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
              >
                {user?.role}
              </span>
              <span className="text-[10px] text-slate-500 truncate">
                • {user?.tenantName}
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="p-3 border-b border-slate-100 flex items-center space-x-1 overflow-x-auto no-scrollbar">
          {["ALL", "NEW", "IN_PROGRESS", "CLOSED"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition whitespace-nowrap ${
                statusFilter === s
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>

        {/* Leads List */}
        <div className="flex-1 overflow-y-auto">
          {loadingLeads ? (
            <div className="flex flex-col items-center justify-center h-40 space-y-2 opacity-50">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs">Loading leads...</p>
            </div>
          ) : leads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 opacity-30 px-8 text-center">
              <RefreshCw className="w-12 h-12 mb-2" />
              <p className="text-sm font-medium">No leads found</p>
            </div>
          ) : (
            leads.map((lead) => (
              <div
                key={lead.id}
                onClick={() => handleSelectLead(lead)}
                className={`p-4 border-b border-slate-50 cursor-pointer transition flex items-start space-x-3 ${
                  selectedLead?.id === lead.id
                    ? "bg-blue-50 border-l-4 border-l-blue-600"
                    : "hover:bg-slate-50"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${selectedLead?.id === lead.id ? "bg-blue-500" : "bg-slate-300"}`}
                >
                  {lead.name ? lead.name[0] : "#"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold truncate text-slate-900">
                      {lead.name || lead.phone}
                    </h3>
                    <span className="text-[10px] text-slate-400">
                      {format(new Date(lead.updatedAt), "HH:mm")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mb-1">
                    {lead.phone}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(lead.status)}
                      <span className="text-[10px] font-medium text-slate-500 uppercase">
                        {lead.status.replace("_", " ")}
                      </span>
                    </div>
                    {lead.assignedTo && (
                      <div className="flex items-center text-[10px] bg-slate-100 px-1 rounded text-slate-600">
                        <UserIcon className="w-2.5 h-2.5 mr-0.5" />
                        {lead.assignedTo.email.split("@")[0]}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content - Conversation */}
      <div className="flex-1 flex flex-col bg-slate-50 relative overflow-hidden">
        {selectedLead ? (
          <>
            {/* Conversation Header */}
            <div className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between shrink-0 shadow-sm z-10">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  {selectedLead.name ? selectedLead.name[0] : "#"}
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 leading-none">
                    {selectedLead.name || selectedLead.phone}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedLead.phone}
                  </p>
                </div>
              </div>

              {user?.role === Role.ADMIN && (
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-slate-400 italic">
                    Admin Controls
                  </span>
                  <div className="h-4 w-[1px] bg-slate-200 mx-2"></div>
                  <button className="flex items-center space-x-1 text-xs bg-indigo-50 text-indigo-700 font-semibold px-3 py-1.5 rounded-md border border-indigo-100 hover:bg-indigo-100 transition shadow-sm">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Assign Lead</span>
                  </button>
                </div>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.direction === MessageDirection.OUTBOUND ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[70%] px-4 py-2 rounded-2xl shadow-sm text-sm relative group ${
                      msg.direction === MessageDirection.OUTBOUND
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : "bg-white text-slate-800 border border-slate-100 rounded-tl-none"
                    }`}
                  >
                    <p>{msg.text}</p>
                    <div
                      className={`text-[10px] mt-1 opacity-60 ${
                        msg.direction === MessageDirection.OUTBOUND
                          ? "text-blue-100"
                          : "text-slate-400"
                      }`}
                    >
                      {format(new Date(msg.createdAt), "HH:mm")}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
              <form
                onSubmit={handleSendMessage}
                className="flex items-end space-x-2 max-w-4xl mx-auto"
              >
                <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 flex items-center focus-within:ring-2 focus-within:ring-blue-500 transition">
                  <textarea
                    rows={1}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e as unknown as React.FormEvent);
                      }
                    }}
                    placeholder="Type your message..."
                    className="flex-1 bg-transparent outline-none text-sm resize-none py-1 h-8 max-h-32"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl transition disabled:opacity-50 shadow-md transform active:scale-95"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
            <div className="w-24 h-24 bg-white rounded-3xl shadow-soft flex items-center justify-center mb-6">
              <MessageSquare className="w-12 h-12 text-slate-200" />
            </div>
            <h2 className="text-xl font-bold text-slate-400">
              Select a lead to start chatting
            </h2>
            <p className="text-sm mt-2 opacity-60">
              Meras - Smart WhatsApp Management Platform
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
