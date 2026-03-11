import { useState } from "react";
import { Clock, Repeat, MapPin, Flag, Check, Pencil, X } from "lucide-react";

const bids = [
  { id: "1", initials: "MA", color: "#3B82F6", name: "Marcus A.", amount: 42.0 },
  { id: "2", initials: "JD", color: "#10B981", name: "James D.", amount: 38.5 },
  { id: "3", initials: "RK", color: "#F59E0B", name: "Rachel K.", amount: 45.0 },
];

export function BidsReceived() {
  const [accepted, setAccepted] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#F0F0F0] flex items-end justify-center font-['Inter']">
      <div className="w-full max-w-[390px] bg-white rounded-t-[28px] shadow-2xl overflow-hidden">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-black/15" />
        </div>

        {/* Header */}
        <div className="px-4 pt-2 pb-3">
          <h2 className="text-[18px] font-bold tracking-tight">Sarah's Route</h2>
        </div>

        {/* Status badges */}
        <div className="px-4 pb-3 flex gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            <Clock className="h-3 w-3" />
            8:30 AM
          </span>
          <span className="inline-flex items-center gap-1.5 bg-black/8 text-black text-xs font-semibold px-3 py-1.5 rounded-full">
            <Repeat className="h-3 w-3" />
            Recurring
          </span>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* Route */}
        <div className="px-4 py-4">
          <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-3">Route</p>
          <div className="border border-black/8 rounded-[16px] divide-y divide-black/6 overflow-hidden">
            <div className="flex items-center gap-3 px-3 py-3">
              <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                <MapPin className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[11px] text-black/40 font-medium">From</p>
                <p className="text-[13px] font-semibold text-black">123 Maple St, Brooklyn</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-3 py-3">
              <div className="w-7 h-7 rounded-full bg-black flex items-center justify-center shrink-0">
                <Flag className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[11px] text-black/40 font-medium">To</p>
                <p className="text-[13px] font-semibold text-black">PS 321, Park Slope</p>
              </div>
            </div>
          </div>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* Bids section */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest">
              Bids Received
            </p>
            <span className="bg-black text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {bids.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {bids.map((bid) => (
              <div
                key={bid.id}
                className={[
                  "flex items-center gap-3 px-3 py-3 rounded-[16px] border transition-all",
                  accepted === bid.id
                    ? "border-black bg-black/4"
                    : "border-black/8 bg-white",
                ].join(" ")}
              >
                {/* Avatar */}
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white text-sm font-bold"
                  style={{ backgroundColor: bid.color }}
                >
                  {bid.initials}
                </div>

                {/* Name + amount */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[14px] text-black">{bid.name}</p>
                  <p className="text-[18px] font-bold text-black">${bid.amount.toFixed(2)}</p>
                </div>

                {/* Accept button */}
                {accepted === bid.id ? (
                  <div className="flex items-center gap-1.5 bg-black text-white text-xs font-semibold px-3 py-2 rounded-[10px]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    Accepted
                  </div>
                ) : (
                  <button
                    onClick={() => setAccepted(bid.id)}
                    className="bg-black text-white text-xs font-semibold px-3 py-2 rounded-[10px] active:opacity-70 transition-opacity"
                  >
                    Accept
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* Bottom actions */}
        <div className="px-4 py-4 space-y-2">
          <button className="w-full h-[48px] flex items-center gap-3 px-4 border border-black/10 rounded-[14px] bg-white text-black font-medium text-[14px]">
            <Pencil className="h-4 w-4 text-black/40" />
            Edit Route
          </button>
          <button className="w-full h-[48px] flex items-center gap-3 px-4 border border-red-100 rounded-[14px] bg-white text-red-500 font-medium text-[14px]">
            <X className="h-4 w-4" />
            Cancel Route
          </button>
        </div>

        <div className="h-6 bg-white" />
      </div>
    </div>
  );
}
