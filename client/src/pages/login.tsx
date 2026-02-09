import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useGoogleLogin } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/otp-input";
import { SuccessModal } from "@/components/success-modal";
import { Phone, Mail, ArrowLeft, User, Loader2 } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { apiRequest, queryClient } from "@/lib/queryClient";
import appScreenshot from "@assets/Screenshot_2026-02-08_at_6.18.32_PM_1770592723219.png";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const hasGoogleAuth = !!GOOGLE_CLIENT_ID;

type LoginStep =
  | "welcome"
  | "phone"
  | "phone-otp"
  | "email"
  | "email-otp"
  | "name"
  | "alt-contact"
  | "alt-otp"
  | "success";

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
        const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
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
      size="lg"
      className="w-full rounded-[20px] min-h-[55px] text-base font-bold border-[#9ea3ae] bg-black text-white dark:bg-black dark:text-white"
      data-testid="button-google"
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <>
          <SiGoogle className="h-[18px] w-[18px] mr-2" />
          Continue with Google
        </>
      )}
    </Button>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();

  const [step, setStep] = useState<LoginStep>("welcome");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [googleUser, setGoogleUser] = useState<{ email?: string; name?: string } | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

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

  const handlePhoneOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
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
            setSuccessMessage("Welcome back! You're all set.");
            setStep("success");
          }
        }
      } catch {
        setError("Something went wrong. Please try again.");
      } finally {
        setIsLoading(false);
        setOtp("");
      }
    },
    [isNewUser, phoneNumber, checkUserMutation, loginMutation]
  );

  const handlePhoneOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handlePhoneOtpComplete(otp);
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

  const handleEmailOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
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
            setSuccessMessage("Welcome back! You're all set.");
            setStep("success");
          }
        }
      } catch {
        setError("Something went wrong. Please try again.");
      } finally {
        setIsLoading(false);
        setOtp("");
      }
    },
    [isNewUser, email, checkUserMutation, loginMutation]
  );

  const handleEmailOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handleEmailOtpComplete(otp);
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

  const handleAltOtpComplete = useCallback(
    async (code: string) => {
      if (code !== TEST_OTP) {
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
        setSuccessMessage("Your account is ready. Let's get started!");
        setStep("success");
      } catch {
        setError("Failed to create account. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [phoneNumber, email, fullName, createUserMutation, loginMutation]
  );

  const handleAltOtpSubmit = async () => {
    if (otp.length !== 4) {
      setError("Please enter the 4-digit code");
      return;
    }
    handleAltOtpComplete(otp);
  };

  const handleGoogleSuccess = async (userInfo: { email: string; name?: string }) => {
    setIsLoading(true);
    try {
      const checkResult = await checkUserMutation.mutateAsync({
        type: "email",
        value: userInfo.email,
      });

      if (checkResult.exists && checkResult.userId) {
        await loginMutation.mutateAsync({ userId: checkResult.userId });
        setSuccessMessage("Welcome back! You're all set.");
        setStep("success");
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

  const handleSuccessClose = () => {
    setLocation("/");
  };

  const goBack = () => {
    setError("");
    setOtp("");

    switch (step) {
      case "phone":
        setStep("welcome");
        break;
      case "phone-otp":
        setStep("phone");
        break;
      case "email":
        setStep("welcome");
        break;
      case "email-otp":
        setStep("email");
        break;
      case "name":
        if (googleUser) {
          setGoogleUser(null);
          setStep("welcome");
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
    <>
      {step === "welcome" && (
        <div className="h-screen relative flex flex-col overflow-hidden" data-testid="welcome-screen">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-110"
            style={{ backgroundImage: `url(${appScreenshot})`, filter: "blur(6px)" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/70" />

          <div className="relative flex-1 min-h-0" />

          <div className="relative bg-background rounded-t-3xl shrink-0 max-h-[75vh] flex flex-col" data-testid="welcome-bottom-sheet">
            <div className="overflow-y-auto px-6 pt-8 pb-6 space-y-5">
            <div className="w-10 h-1 bg-muted-foreground/30 rounded-full mx-auto" />

            <div className="text-center space-y-1">
              <h1 className="text-2xl font-bold tracking-tight" data-testid="text-welcome-title">
                Manage your routes
              </h1>
              <p className="text-muted-foreground text-sm" data-testid="text-welcome-description">
                Smart scheduling for pickups and drop-offs
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() => { setError(""); setStep("phone"); }}
                  disabled={isLoading}
                  size="lg"
                  className="flex-1 rounded-[20px] min-h-[55px] text-base font-medium bg-white text-[#101828] border-[#e5e7eb] dark:bg-white dark:text-[#101828]"
                  data-testid="button-enter-phone"
                >
                  Phone
                </Button>
                <Button
                  variant="outline"
                  onClick={() => { setError(""); setStep("email"); }}
                  disabled={isLoading}
                  size="lg"
                  className="flex-1 rounded-[20px] min-h-[55px] text-base font-bold border-[#9ea3ae] bg-black text-white dark:bg-black dark:text-white"
                  data-testid="button-continue-email"
                >
                  Email
                </Button>
              </div>

              {hasGoogleAuth ? (
                <GoogleLoginButton
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  disabled={isLoading}
                />
              ) : (
                <Button
                  variant="outline"
                  disabled
                  size="lg"
                  className="w-full rounded-[20px] min-h-[55px] text-base font-bold border-[#9ea3ae] bg-black text-white dark:bg-black dark:text-white"
                  data-testid="button-google"
                >
                  <SiGoogle className="h-[18px] w-[18px] mr-2" />
                  Continue with Google
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground text-center" data-testid="text-terms">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
            </div>
          </div>
        </div>
      )}

      {step !== "welcome" && (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          {step === "phone" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-phone-title">
                    Enter your phone number
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-phone-description">
                    We'll send you a verification code
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone-entry" className="text-sm font-medium">
                    Phone number
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone-entry"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handlePhoneSubmit()}
                      className="pl-10"
                      autoFocus
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handlePhoneSubmit}
                  disabled={isLoading}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-send-code"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send verification code"}
                </Button>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => { setError(""); setPhoneNumber(""); setStep("email"); }}
                    className="text-sm text-muted-foreground"
                    data-testid="button-switch-email"
                  >
                    <Mail className="h-4 w-4 mr-1" />
                    Use email instead
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === "email" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-email-title">
                    Enter your email
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-email-description">
                    We'll send you a verification code
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleEmailSubmit()}
                      className="pl-10"
                      autoFocus
                      data-testid="input-email"
                    />
                  </div>
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handleEmailSubmit}
                  disabled={isLoading}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-send-code"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send verification code"}
                </Button>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => { setError(""); setEmail(""); setStep("phone"); }}
                    className="text-sm text-muted-foreground"
                    data-testid="button-switch-phone"
                  >
                    <Phone className="h-4 w-4 mr-1" />
                    Use phone instead
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === "phone-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">{phoneNumber}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handlePhoneOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handlePhoneOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-verify"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Verify"}
                </Button>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}

          {step === "email-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handleEmailOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handleEmailOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-verify"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Verify"}
                </Button>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}

          {step === "name" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                    <User className="h-7 w-7 text-primary" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-name-title">
                    What's your name?
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-name-description">Let us know how to address you</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">
                    Full name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleNameSubmit()}
                    autoFocus
                    data-testid="input-name"
                  />
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handleNameSubmit}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-continue"
                >
                  Continue
                </Button>
              </div>
            </>
          )}

          {step === "alt-contact" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                    {needsPhone ? <Phone className="h-7 w-7 text-primary" /> : <Mail className="h-7 w-7 text-primary" />}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-alt-contact-title">
                    {needsPhone ? "Add your phone number" : "Add your email"}
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-alt-contact-description">For account recovery and notifications</p>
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
                          className="pl-10"
                          autoFocus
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
                          className="pl-10"
                          autoFocus
                          data-testid="input-alt-contact"
                        />
                      </>
                    )}
                  </div>
                </div>

                {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handleAltContactSubmit}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-send-code"
                >
                  Send verification code
                </Button>
              </div>
            </>
          )}

          {step === "alt-otp" && (
            <>
              <div className="space-y-6">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={goBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>

                <div className="space-y-2">
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-otp-title">
                    Code Verification
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-otp-description">
                    Enter the 4-digit code sent to{" "}
                    <span className="font-medium text-foreground">
                      {needsPhone ? phoneNumber : email}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={handleAltOtpComplete}
                  disabled={isLoading}
                />

                <div className="text-center">
                  <p className="text-xs text-muted-foreground" data-testid="text-demo-code">
                    Demo code: <span className="font-mono font-medium">1234</span>
                  </p>
                </div>

                {error && <p className="text-sm text-destructive text-center" data-testid="text-error">{error}</p>}

                <Button
                  onClick={handleAltOtpSubmit}
                  disabled={isLoading || otp.length !== 4}
                  size="lg"
                  className="w-full text-base font-medium"
                  data-testid="button-complete"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Complete setup"}
                </Button>

                <Button
                  variant="ghost"
                  className="w-full text-sm text-muted-foreground"
                  data-testid="button-resend-code"
                >
                  Didn't receive the code? <span className="font-medium text-foreground ml-1">Resend</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-6 text-center">
        <p className="text-xs text-muted-foreground" data-testid="text-terms">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>

      <SuccessModal
        open={step === "success"}
        onClose={handleSuccessClose}
        title={isNewUser ? "Account Created!" : "Verification Success"}
        message={successMessage}
        buttonText={isNewUser ? "Get Started" : "Continue"}
      />
    </div>
      )}
    </>
  );
}
