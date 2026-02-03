import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useGoogleLogin } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Phone, Mail, ArrowRight, ArrowLeft, Check, User, Loader2, Car } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { apiRequest, queryClient } from "@/lib/queryClient";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const hasGoogleAuth = !!GOOGLE_CLIENT_ID;

type LoginStep = 
  | "phone" 
  | "phone-otp" 
  | "email" 
  | "email-otp" 
  | "name" 
  | "alt-contact" 
  | "alt-otp";

const TEST_OTP = "1234";

interface GoogleLoginButtonProps {
  onSuccess: (userInfo: { email: string; name?: string }) => void;
  onError: () => void;
  disabled?: boolean;
}

function GoogleLoginButton({ onSuccess, onError, disabled }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      try {
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        const userInfo = await userInfoRes.json();
        onSuccess(userInfo);
      } catch {
        onError();
      } finally {
        setLoading(false);
      }
    },
    onError: () => {
      onError();
    },
  });

  return (
    <Button
      variant="outline"
      onClick={() => googleLogin()}
      disabled={disabled || loading}
      className="w-full h-12 text-base font-medium"
      data-testid="button-google"
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <>
          <SiGoogle className="h-4 w-4 mr-2" />
          Continue with Google
        </>
      )}
    </Button>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();
  
  const [step, setStep] = useState<LoginStep>("phone");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [googleUser, setGoogleUser] = useState<{email?: string; name?: string} | null>(null);

  const checkUserMutation = useMutation({
    mutationFn: async (data: { type: "phone" | "email"; value: string }) => {
      const res = await apiRequest("POST", "/api/auth/check-user", data);
      return res.json();
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { phone?: string; email?: string; fullName: string }) => {
      const res = await apiRequest("POST", "/api/app-users", data);
      return res.json();
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: { userId: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const handlePhoneSubmit = async () => {
    if (!phoneNumber.trim()) {
      setError("Please enter your phone number");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      const result = await checkUserMutation.mutateAsync({ type: "phone", value: phoneNumber });
      setIsNewUser(!result.exists);
      setStep("phone-otp");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    
    if (otp !== TEST_OTP) {
      setError("Invalid code. Use 1234 for demo.");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      if (isNewUser) {
        setStep("name");
      } else {
        const result = await checkUserMutation.mutateAsync({ type: "phone", value: phoneNumber });
        if (result.userId) {
          await loginMutation.mutateAsync({ userId: result.userId });
          setLocation("/");
        }
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
      setOtp("");
    }
  };

  const handleEmailSubmit = async () => {
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      const result = await checkUserMutation.mutateAsync({ type: "email", value: email });
      setIsNewUser(!result.exists);
      setStep("email-otp");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    
    if (otp !== TEST_OTP) {
      setError("Invalid code. Use 1234 for demo.");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      if (isNewUser) {
        setStep("name");
      } else {
        const result = await checkUserMutation.mutateAsync({ type: "email", value: email });
        if (result.userId) {
          await loginMutation.mutateAsync({ userId: result.userId });
          setLocation("/");
        }
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
      setOtp("");
    }
  };

  const handleNameSubmit = () => {
    if (!fullName.trim()) {
      setError("Please enter your full name");
      return;
    }
    setError("");
    setStep("alt-contact");
  };

  const handleAltContactSubmit = async () => {
    const startedWithPhone = phoneNumber && !googleUser;
    const altValue = startedWithPhone ? email : phoneNumber;
    
    if (!altValue.trim()) {
      setError(startedWithPhone ? "Please enter your email" : "Please enter your phone number");
      return;
    }
    
    setError("");
    setStep("alt-otp");
  };

  const handleAltOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    
    if (otp !== TEST_OTP) {
      setError("Invalid code. Use 1234 for demo.");
      return;
    }
    
    setError("");
    setIsLoading(true);
    
    try {
      const userData = {
        phone: phoneNumber || undefined,
        email: email || undefined,
        fullName: fullName,
        phoneVerified: !!phoneNumber,
        emailVerified: !!email,
      };
      
      const newUser = await createUserMutation.mutateAsync(userData);
      await loginMutation.mutateAsync({ userId: newUser.id });
      setLocation("/");
    } catch {
      setError("Failed to create account. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (userInfo: { email: string; name?: string }) => {
    setIsLoading(true);
    try {
      const checkResult = await checkUserMutation.mutateAsync({ 
        type: "email", 
        value: userInfo.email 
      });
      
      if (checkResult.exists && checkResult.userId) {
        await loginMutation.mutateAsync({ userId: checkResult.userId });
        setLocation("/");
      } else {
        setGoogleUser({ email: userInfo.email, name: userInfo.name });
        setEmail(userInfo.email || "");
        setFullName(userInfo.name || "");
        setIsNewUser(true);
        
        if (!userInfo.name) {
          setStep("name");
        } else {
          setStep("alt-contact");
        }
      }
    } catch {
      setError("Google login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google login failed. Please try again.");
  };

  const goBack = () => {
    setError("");
    setOtp("");
    
    switch (step) {
      case "phone-otp":
        setStep("phone");
        break;
      case "email":
        setStep("phone");
        break;
      case "email-otp":
        setStep("email");
        break;
      case "name":
        if (googleUser) {
          setGoogleUser(null);
          setStep("phone");
        } else if (email && !phoneNumber) {
          setStep("email-otp");
        } else {
          setStep("phone-otp");
        }
        break;
      case "alt-contact":
        setStep("name");
        break;
      case "alt-otp":
        setStep("alt-contact");
        break;
    }
  };

  const needsPhone = googleUser || (email && !phoneNumber);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          {step === "phone" && (
            <>
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Car className="h-8 w-8 text-primary-foreground" />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight">Welcome</h1>
                <p className="text-muted-foreground text-sm">Enter your phone number to get started</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">Phone number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handlePhoneSubmit()}
                      className="pl-10 h-12"
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <Button
                  onClick={handlePhoneSubmit}
                  disabled={isLoading}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-continue"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>

                {hasGoogleAuth && (
                  <>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <Separator className="w-full" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">or</span>
                      </div>
                    </div>

                    <GoogleLoginButton 
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      disabled={isLoading}
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setStep("email")}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-use-email"
                >
                  Use email instead
                </button>
              </div>
            </>
          )}

          {step === "email" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <h1 className="text-2xl font-semibold tracking-tight">Enter your email</h1>
                  <p className="text-muted-foreground text-sm">We'll send you a verification code</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleEmailSubmit()}
                      className="pl-10 h-12"
                      data-testid="input-email"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <Button
                  onClick={handleEmailSubmit}
                  disabled={isLoading}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-continue"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </>
          )}

          {step === "phone-otp" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">Enter verification code</h1>
                  <p className="text-muted-foreground text-sm">
                    Sent to <span className="font-medium text-foreground">{phoneNumber}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0000"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => e.key === "Enter" && otp.length === 4 && handlePhoneOtpSubmit()}
                    className="text-center text-3xl tracking-[0.5em] h-16 font-mono"
                    data-testid="input-otp"
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <Button
                  onClick={handlePhoneOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-verify"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "Verify"
                  )}
                </Button>
              </div>
            </>
          )}

          {step === "email-otp" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">Enter verification code</h1>
                  <p className="text-muted-foreground text-sm">
                    Sent to <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0000"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => e.key === "Enter" && otp.length === 4 && handleEmailOtpSubmit()}
                    className="text-center text-3xl tracking-[0.5em] h-16 font-mono"
                    data-testid="input-otp"
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <Button
                  onClick={handleEmailOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-verify"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "Verify"
                  )}
                </Button>
              </div>
            </>
          )}

          {step === "name" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <User className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">What's your name?</h1>
                  <p className="text-muted-foreground text-sm">Let us know how to address you</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">Full name</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleNameSubmit()}
                    className="h-12"
                    data-testid="input-name"
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <Button
                  onClick={handleNameSubmit}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-next"
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </>
          )}

          {step === "alt-contact" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    {needsPhone ? (
                      <Phone className="h-7 w-7 text-primary" />
                    ) : (
                      <Mail className="h-7 w-7 text-primary" />
                    )}
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">
                    {needsPhone ? "Add your phone number" : "Add your email"}
                  </h1>
                  <p className="text-muted-foreground text-sm">
                    For account recovery and notifications
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="alt-contact" className="text-sm font-medium">
                    {needsPhone ? "Phone number" : "Email address"}
                  </Label>
                  <div className="relative">
                    {needsPhone ? (
                      <>
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="alt-contact"
                          type="tel"
                          placeholder="(555) 123-4567"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleAltContactSubmit()}
                          className="pl-10 h-12"
                          data-testid="input-alt-contact"
                        />
                      </>
                    ) : (
                      <>
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="alt-contact"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleAltContactSubmit()}
                          className="pl-10 h-12"
                          data-testid="input-alt-contact"
                        />
                      </>
                    )}
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <Button
                  onClick={handleAltContactSubmit}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-next"
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </>
          )}

          {step === "alt-otp" && (
            <>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight">Enter verification code</h1>
                  <p className="text-muted-foreground text-sm">
                    Sent to <span className="font-medium text-foreground">
                      {needsPhone ? phoneNumber : email}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0000"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => e.key === "Enter" && otp.length === 4 && handleAltOtpSubmit()}
                    className="text-center text-3xl tracking-[0.5em] h-16 font-mono"
                    data-testid="input-alt-otp"
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <Button
                  onClick={handleAltOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  className="w-full h-12 text-base font-medium"
                  data-testid="button-complete"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Complete setup
                      <Check className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-6 text-center">
        <p className="text-xs text-muted-foreground">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
