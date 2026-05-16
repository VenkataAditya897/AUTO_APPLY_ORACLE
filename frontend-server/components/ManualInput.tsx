"use client";

import { useState } from "react";
import { addManualJob } from "@/services/api";

export default function ManualInput() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim()) return;

    try {
      setLoading(true);
      await addManualJob(text);

      setText("");
      alert("Added to queue ✅");
    } catch (err) {
      console.error(err);
      alert("Failed to add");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background: "#1a1a1a",
        border: "1px solid #2a2a2a",
        borderRadius: "14px",
        padding: "16px",
        marginBottom: "20px",
      }}
    >
      <h3
        style={{
          color: "#fff",
          fontSize: "0.95rem",
          marginBottom: "10px",
          fontWeight: 600,
        }}
      >
        Add Job Manually
      </h3>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste job message here..."
        rows={4}
        style={{
          width: "100%",
          background: "#111",
          border: "1px solid #333",
          borderRadius: "10px",
          padding: "10px",
          color: "#fff",
          fontSize: "0.85rem",
          marginBottom: "10px",
        }}
      />

      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{
          background: "#2563EB",
          border: "none",
          padding: "8px 16px",
          borderRadius: "8px",
          color: "#fff",
          fontSize: "0.85rem",
          cursor: "pointer",
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? "Adding..." : "Add to Queue"}
      </button>
    </div>
  );
}
