import { useState } from "react";
import { User, Users, Gavel, ChevronRight } from "lucide-react";

type AssignmentType = "specific" | "open" | "bid";

const options: {
  id: AssignmentType;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}[] = [
  {
    id: "specific",
    icon: <User className="h-5 w-5 text-white" strokeWidth={2.25} />,
    title: "Specific Driver",
    subtitle: "Assign to one driver",
  },
  {
    id: "open",
    icon: <Users className="h-5 w-5 text-white" strokeWidth={2.25} />,
    title: "Open to All",
    subtitle: "First to accept gets it",
  },
  {
    id: "bid",
    icon: <Gavel className="h-5 w-5 text-white" strokeWidth={2.25} />,
    title: "Accept Bids",
    subtitle: "Drivers bid, you choose",
  },
];

export function AssignToSelector() {
  const [selected, setSelected] = useState<AssignmentType>("specific");

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex items-start justify-center pt-10 px-4 font-['Inter']">
      <div className="w-full max-w-[390px] space-y-4">
        {/* Section label */}
        <p className="text-xs font-semibold text-black/40 tracking-widest uppercase pl-1">
          Assign To
        </p>

        {/* Options */}
        <div className="space-y-3">
          {options.map((option) => {
            const isSelected = selected === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelected(option.id)}
                className={[
                  "w-full flex items-center gap-4 px-4 py-4 rounded-[20px] bg-white text-left transition-all duration-150",
                  isSelected
                    ? "ring-2 ring-black shadow-sm"
                    : "ring-1 ring-black/8 shadow-sm",
                ].join(" ")}
              >
                {/* Icon circle */}
                <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center shrink-0">
                  {option.icon}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[15px] text-black leading-tight">
                    {option.title}
                  </p>
                  <p className="text-sm text-black/40 mt-0.5">{option.subtitle}</p>
                </div>

                {/* Radio dot — right side */}
                <div
                  className={[
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                    isSelected ? "border-black" : "border-black/20",
                  ].join(" ")}
                >
                  {isSelected && (
                    <div className="w-2.5 h-2.5 rounded-full bg-black" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Driver picker (only shown for Specific Driver) */}
        {selected === "specific" && (
          <div className="pt-1">
            <button
              type="button"
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-[20px] bg-white ring-1 ring-black/8 shadow-sm"
            >
              <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center shrink-0">
                <User className="h-4.5 w-4.5 text-white" strokeWidth={2.25} />
              </div>
              <span className="font-medium text-[15px] text-black/40">Select Driver</span>
            </button>
          </div>
        )}

        {/* Continue button */}
        <div className="pt-4">
          <button
            type="button"
            className="w-full h-[55px] bg-black text-white font-semibold text-base rounded-[20px] flex items-center justify-center gap-2"
          >
            Continue
            <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
