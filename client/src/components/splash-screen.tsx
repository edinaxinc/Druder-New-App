import { useState, useRef } from "react";
import splashVideo from "@assets/Splash_screen_1770741037675.mp4";

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [fading, setFading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoEnd = () => {
    setFading(true);
    setTimeout(onComplete, 500);
  };

  const handleSkip = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setFading(true);
    setTimeout(onComplete, 300);
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-black flex items-center justify-center transition-opacity duration-500 ${fading ? "opacity-0" : "opacity-100"}`}
      onClick={handleSkip}
      data-testid="splash-screen"
    >
      <video
        ref={videoRef}
        src={splashVideo}
        autoPlay
        muted
        playsInline
        onEnded={handleVideoEnd}
        onError={handleSkip}
        className="w-full h-full object-cover"
        data-testid="splash-video"
      />
    </div>
  );
}
