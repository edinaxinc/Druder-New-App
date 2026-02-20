import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import chatImage from "@assets/ChatGPT_Image_Feb_20,_2026,_03_39_44_AM_1771576833555.png";

export default function Chat() {
  const [isHeaderStuck, setIsHeaderStuck] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsHeaderStuck(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className={cn(
        "sticky top-0 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 pt-16 pb-2 border-b transition-[border-color] duration-200",
        isHeaderStuck ? "border-border" : "border-transparent"
      )}>
        <div className="flex items-center gap-2">
          <MessageCircle className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Chat</h1>
        </div>
      </div>

      <div className="px-4 pt-4">
        <Card className="rounded-[20px] overflow-hidden border border-border">
          <div className="relative">
            <img
              src={chatImage}
              alt="Chat coming soon"
              className="w-full h-auto object-cover"
              data-testid="img-chat-coming-soon"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 mb-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                </span>
                <span className="text-white text-sm font-medium">In Development</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">Coming Soon</h2>
              <p className="text-white/80 text-sm">
                Chat with your drivers and clients directly in Druder
              </p>
            </div>
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Card className="rounded-[20px] p-4 text-center border border-border">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center mx-auto mb-2">
              <MessageCircle className="h-5 w-5 text-blue-500" />
            </div>
            <p className="text-sm font-semibold">Direct Messages</p>
            <p className="text-xs text-muted-foreground mt-1">1-on-1 conversations</p>
          </Card>
          <Card className="rounded-[20px] p-4 text-center border border-border">
            <div className="w-10 h-10 rounded-full bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center mx-auto mb-2">
              <MessageCircle className="h-5 w-5 text-purple-500" />
            </div>
            <p className="text-sm font-semibold">Route Updates</p>
            <p className="text-xs text-muted-foreground mt-1">Real-time notifications</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
