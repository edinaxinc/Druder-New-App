import { useState } from "react";
import { Clock, Repeat, MapPin, Flag, Check, Pencil, Trash2, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, DollarSign } from "lucide-react";

const CLIENT_RATE = 42.50;   // projection at regular pricing (what client pays)
const BID_RATE   = 26.00;    // projection at bid pricing (driver baseline)
const MARGIN     = +(CLIENT_RATE - BID_RATE).toFixed(2);

const bids = [
  {
    id: "1", initials: "MA", color: "#3B82F6",
    name: "Marcus A.", adjustPct: -8,
    bidAmount: +(BID_RATE * 0.92).toFixed(2),
  },
  {
    id: "2", initials: "JD", color: "#10B981",
    name: "James D.", adjustPct: 0,
    bidAmount: BID_RATE,
  },
  {
    id: "3", initials: "RK", color: "#F59E0B",
    name: "Rachel K.", adjustPct: 12,
    bidAmount: +(BID_RATE * 1.12).toFixed(2),
  },
];

function ProfitPill({ profit }: { profit: number }) {
  const good = profit >= MARGIN;
  return (
    <span
      className={[
        "text-[11px] font-bold px-2 py-0.5 rounded-full",
        good
          ? "bg-green-100 text-green-700"
          : "bg-orange-100 text-orange-700",
      ].join(" ")}
    >
      +${profit.toFixed(2)} profit
    </span>
  );
}

export function BidManagement() {
  const [accepted, setAccepted] = useState<string | null>(null);
  const [ratesOpen, setRatesOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F0F0F0] flex items-end justify-center font-['Inter']">
      <div className="w-full max-w-[390px] bg-white rounded-t-[28px] shadow-2xl overflow-hidden">

        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-black/15" />
        </div>

        {/* Header */}
        <div className="px-4 pt-2 pb-2">
          <h2 className="text-[18px] font-bold tracking-tight">Sarah's Route</h2>
        </div>

        {/* Status badges */}
        <div className="px-4 pb-3 flex gap-2">
          <span className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            <Clock className="h-3 w-3" /> 8:30 AM
          </span>
          <span className="inline-flex items-center gap-1.5 bg-black/8 text-black text-xs font-semibold px-3 py-1.5 rounded-full">
            <Repeat className="h-3 w-3" /> Recurring
          </span>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* Route */}
        <div className="px-4 py-3">
          <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">Route</p>
          <div className="border border-black/8 rounded-[16px] divide-y divide-black/6 overflow-hidden">
            <div className="flex items-center gap-3 px-3 py-2.5">
              <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                <MapPin className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[11px] text-black/40 font-medium">From</p>
                <p className="text-[13px] font-semibold text-black">123 Maple St, Brooklyn</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-3 py-2.5">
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

        {/* ── PRICING SNAPSHOT ── */}
        <div className="px-4 py-3">
          <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">Pricing Snapshot</p>

          <div className="rounded-[18px] border border-black/8 overflow-hidden">
            {/* Two projections side-by-side */}
            <div className="grid grid-cols-2 divide-x divide-black/6">
              {/* Left: client billing */}
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide mb-0.5">
                  Client billing
                </p>
                <p className="text-[22px] font-bold text-black leading-tight">
                  ${CLIENT_RATE.toFixed(2)}
                </p>
                <p className="text-[10px] text-black/40 mt-0.5">your regular rates</p>
              </div>

              {/* Right: bid baseline */}
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide mb-0.5">
                  Driver baseline
                </p>
                <p className="text-[22px] font-bold text-black leading-tight">
                  ${BID_RATE.toFixed(2)}
                </p>
                <p className="text-[10px] text-black/40 mt-0.5">your bid rates</p>
              </div>
            </div>

            {/* Margin bar */}
            <div className="bg-green-50 border-t border-green-100 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-green-600" />
                <p className="text-[12px] font-semibold text-green-700">
                  Built-in margin: <span className="text-green-800">${MARGIN.toFixed(2)}</span>
                </p>
              </div>
              <span className="text-[11px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                {Math.round((MARGIN / CLIENT_RATE) * 100)}% margin
              </span>
            </div>

            {/* Expandable rate details */}
            <button
              onClick={() => setRatesOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-2 border-t border-black/6 text-[11px] text-black/40 font-medium bg-black/[0.02] active:bg-black/5"
            >
              Rate details
              {ratesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {ratesOpen && (
              <div className="border-t border-black/6 grid grid-cols-2 divide-x divide-black/6 text-[11px]">
                <div className="px-4 py-2.5 space-y-1 text-black/60">
                  <p>$80/hr driving</p>
                  <p>$50/hr waiting</p>
                  <p>$10/stop</p>
                  <p>+50% round trip</p>
                </div>
                <div className="px-4 py-2.5 space-y-1 text-black/60">
                  <p>$50/hr driving</p>
                  <p>$30/hr waiting</p>
                  <p>$5/stop</p>
                  <p>+35% round trip</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* ── BIDS ── */}
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest">Bids Received</p>
            <span className="bg-black text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {bids.length}
            </span>
          </div>

          <div className="space-y-2">
            {bids.map((bid) => {
              const profit = +(CLIENT_RATE - bid.bidAmount).toFixed(2);
              const isAccepted = accepted === bid.id;

              return (
                <div
                  key={bid.id}
                  className={[
                    "rounded-[16px] border transition-all overflow-hidden",
                    isAccepted ? "border-black bg-black/[0.03]" : "border-black/8 bg-white",
                  ].join(" ")}
                >
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    {/* Avatar */}
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white text-sm font-bold"
                      style={{ backgroundColor: bid.color }}
                    >
                      {bid.initials}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <p className="font-semibold text-[13px] text-black">{bid.name}</p>
                        <span className={[
                          "text-[10px] font-bold flex items-center gap-0.5",
                          bid.adjustPct < 0 ? "text-green-600" : bid.adjustPct > 0 ? "text-red-500" : "text-black/40"
                        ].join(" ")}>
                          {bid.adjustPct < 0 ? <TrendingDown className="h-3 w-3" /> : bid.adjustPct > 0 ? <TrendingUp className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                          {bid.adjustPct > 0 ? "+" : ""}{bid.adjustPct}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-[17px] font-bold text-black">${bid.bidAmount.toFixed(2)}</p>
                        <ProfitPill profit={profit} />
                      </div>
                    </div>

                    {/* Accept */}
                    {isAccepted ? (
                      <div className="flex items-center gap-1 bg-black text-white text-[11px] font-semibold px-3 py-1.5 rounded-[10px]">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        Accepted
                      </div>
                    ) : (
                      <button
                        onClick={() => setAccepted(bid.id)}
                        className="bg-black text-white text-[11px] font-semibold px-3 py-1.5 rounded-[10px] active:opacity-70 transition-opacity whitespace-nowrap"
                      >
                        Accept
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-black/6 mx-4" />

        {/* Bottom actions */}
        <div className="px-4 py-3 space-y-2">
          <button className="w-full h-[48px] flex items-center gap-3 px-4 border border-black/10 rounded-[14px] bg-white text-black font-medium text-[14px]">
            <Pencil className="h-4 w-4 text-black/40" />
            Edit Route
          </button>
          <button className="w-full h-[48px] flex items-center gap-3 px-4 border border-red-100 rounded-[14px] bg-white text-red-500 font-medium text-[14px]">
            <Trash2 className="h-4 w-4" />
            Delete Route
          </button>
        </div>

        <div className="h-6 bg-white" />
      </div>
    </div>
  );
}
